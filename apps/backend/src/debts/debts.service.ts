import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Debt } from './schemas/debt.schema';
import { CreateDebtDto } from './dto/create-debt.dto';
import { UpdateDebtDto } from './dto/update-debt.dto';
import { SetInstallmentPaidDto } from './dto/set-installment-paid.dto';
import { Expense } from '../expenses/schemas/expense.schema';
import { UsersService } from '../users/users.service';
import { addMonths, localNoon, todayKey } from '../common/dates';

interface InstallmentSeed {
  period: string;
  amount: number;
  paid: boolean;
}

// Expenses created from paid installments land in this category.
export const DEBT_EXPENSE_CATEGORY = 'Debts';

// Build a uniform schedule: `totalMonths` equal installments starting at
// `startMonth`, with the ones in `paidPeriods` marked paid.
const uniformInstallments = (
  monthlyAmount: number,
  totalMonths: number,
  startMonth: string,
  paidPeriods: string[] = [],
): InstallmentSeed[] => {
  const paid = new Set(paidPeriods);
  return Array.from({ length: totalMonths }, (_, i) => {
    const period = addMonths(startMonth, i);
    return { period, amount: monthlyAmount, paid: paid.has(period) };
  });
};

@Injectable()
export class DebtsService implements OnModuleInit {
  private readonly logger = new Logger(DebtsService.name);

  constructor(
    @InjectModel(Debt.name) private debtModel: Model<Debt>,
    @InjectModel(Expense.name) private expenseModel: Model<Expense>,
    private readonly usersService: UsersService,
  ) {}

  async onModuleInit() {
    await this.seedStarterDebts();
  }

  create(userId: string, dto: CreateDebtDto) {
    const installments = uniformInstallments(
      dto.monthlyAmount,
      dto.totalMonths,
      dto.startMonth,
    );
    return this.debtModel.create({
      name: dto.name,
      paymentDay: dto.paymentDay,
      installments,
      userId,
    });
  }

  findAll(userId: string) {
    return this.debtModel.find({ userId }).sort({ createdAt: 1 });
  }

  // Replacing the schedule (edit form, MCP) keeps the linked expenses in
  // step too: an installment that flips to paid gets its expense, one that
  // flips back to unpaid (or disappears) loses it.
  async update(id: string, userId: string, dto: UpdateDebtDto) {
    const before = await this.debtModel.findOne({ _id: id, userId });
    if (!before) return null;
    const wasPaid = new Map(before.installments.map((i) => [i.period, i.paid]));

    const debt = await this.debtModel.findOneAndUpdate({ _id: id, userId }, dto, {
      returnDocument: 'after',
    });
    if (!debt) return null;

    const now = new Map(debt.installments.map((i) => [i.period, i]));
    for (const inst of debt.installments) {
      if (inst.paid !== (wasPaid.get(inst.period) ?? false)) {
        await this.syncInstallmentExpense(debt, inst.period, inst.paid);
      } else if (inst.paid) {
        // Still paid: refresh the name/amount if they were edited.
        await this.syncInstallmentExpense(debt, inst.period, true);
      }
    }
    for (const [period, paid] of wasPaid) {
      if (paid && !now.has(period)) {
        await this.syncInstallmentExpense(debt, period, false);
      }
    }
    return debt;
  }

  // Mark one installment paid/unpaid. Paying records an expense (so it shows
  // on the expenses page and counts in the real number); un-paying removes it.
  async setInstallmentPaid(
    id: string,
    userId: string,
    period: string,
    dto: SetInstallmentPaidDto,
  ) {
    const debt = await this.debtModel.findOne({ _id: id, userId });
    if (!debt) throw new NotFoundException('Debt not found');

    const installment = debt.installments.find((i) => i.period === period);
    if (!installment) throw new NotFoundException('Installment not found');

    installment.paid = dto.paid;
    debt.markModified('installments');
    await debt.save();

    await this.syncInstallmentExpense(debt, period, dto.paid, dto.paidOn);
    return debt;
  }

  // The expense that records one paid installment, keyed by debt + period.
  // Upsert, so marking paid twice never duplicates it. The date is the day
  // you pay (Bogotá noon, like every stored date), so catching up on a month
  // you were behind counts in the month the money actually left.
  private async syncInstallmentExpense(
    debt: Debt,
    period: string,
    paid: boolean,
    paidOn?: Date,
  ) {
    const userId = debt.userId;
    const link = { userId, debtId: debt._id.toString(), debtPeriod: period };
    if (!paid) {
      await this.expenseModel.deleteMany(link);
      return;
    }
    const installment = debt.installments.find((i) => i.period === period);
    if (!installment) return;
    await this.expenseModel.findOneAndUpdate(
      link,
      {
        $set: {
          description: `${debt.name} · installment ${period}`,
          amount: installment.amount,
          category: DEBT_EXPENSE_CATEGORY,
          paid: true,
        },
        $setOnInsert: { date: paidOn ?? localNoon(todayKey()) },
      },
      { upsert: true },
    );
  }

  async remove(id: string, userId: string) {
    const debt = await this.debtModel.findOneAndDelete({ _id: id, userId });
    // Keep the history of what was paid, but detach it from the gone debt.
    if (debt) {
      await this.expenseModel.updateMany(
        { userId, debtId: id },
        { $unset: { debtId: '', debtPeriod: '' } },
      );
    }
    return debt;
  }

  // Seed the starter debts for the admin user. Also migrates away any
  // pre-installments debts left over from the earlier data model.
  private async seedStarterDebts() {
    // Demo mode seeds its own fake debts (see src/demo).
    if (process.env.DEMO_MODE === 'true') return;

    const email = process.env.ADMIN_EMAIL;
    if (!email) return;

    const admin = await this.usersService.findByEmail(email);
    if (!admin) return;

    const userId = admin._id.toString();

    // Drop debts saved in the old (uniform) shape so they can be re-seeded
    // with the new installment schedule.
    await this.debtModel.deleteMany({
      userId,
      installments: { $exists: false },
    });

    const existing = await this.debtModel.countDocuments({ userId });
    if (existing > 0) return;

    await this.debtModel.create([
      {
        userId,
        name: 'Cooperative personal loan',
        paymentDay: 4,
        installments: uniformInstallments(155000, 24, '2026-03', [
          '2026-03',
          '2026-04',
          '2026-05',
          '2026-06',
          '2026-07',
        ]),
      },
      {
        userId,
        name: 'Motorcycle loan',
        paymentDay: 26,
        installments: uniformInstallments(178000, 12, '2025-12', [
          '2025-12',
          '2026-01',
          '2026-02',
        ]),
      },
      {
        userId,
        name: "Slendy's loan",
        paymentDay: 4,
        // Total 3,000,000 — three uneven payments already made, then a
        // 3-month payoff of the remaining 1,422,667, ending November 2026.
        installments: [
          { period: '2026-06', amount: 214000, paid: true },
          { period: '2026-07', amount: 652000, paid: true },
          { period: '2026-08', amount: 711333, paid: true },
          { period: '2026-09', amount: 474222, paid: false },
          { period: '2026-10', amount: 474222, paid: false },
          { period: '2026-11', amount: 474223, paid: false },
        ],
      },
      {
        userId,
        name: "Mom's cooperative",
        paymentDay: 14,
        installments: uniformInstallments(172000, 24, '2025-05', [
          '2025-05',
          '2025-06',
          '2025-07',
          '2025-08',
          '2025-09',
          '2025-10',
          '2025-11',
          '2025-12',
          '2026-01',
          '2026-02',
          '2026-03',
          '2026-04',
          '2026-05',
          '2026-06',
          '2026-07',
          '2026-08',
        ]),
      },
    ]);
    this.logger.log('Seeded starter debts for admin user');
  }
}
