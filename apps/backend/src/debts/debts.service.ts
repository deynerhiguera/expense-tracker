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

interface InstallmentSeed {
  period: string;
  amount: number;
  paid: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');

// Expenses created from paid installments land in this category.
export const DEBT_EXPENSE_CATEGORY = 'Debts';

// Add `i` months to a "YYYY-MM" string, returning "YYYY-MM".
const addMonths = (ym: string, i: number): string => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + i, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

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

  update(id: string, userId: string, dto: UpdateDebtDto) {
    return this.debtModel.findOneAndUpdate({ _id: id, userId }, dto, {
      new: true,
    });
  }

  // Mark one installment paid/unpaid and keep its expense in sync: paying
  // records an expense (so it counts in the real number and shows on the
  // expenses page); un-paying removes it.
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

    const link = { userId, debtId: debt._id.toString(), debtPeriod: period };
    if (dto.paid) {
      // Upsert so re-marking never duplicates the expense.
      await this.expenseModel.findOneAndUpdate(
        link,
        {
          $set: {
            description: `${debt.name} · installment ${period}`,
            amount: installment.amount,
            category: DEBT_EXPENSE_CATEGORY,
            paid: true,
          },
          $setOnInsert: { date: dto.paidOn ?? new Date() },
        },
        { upsert: true },
      );
    } else {
      await this.expenseModel.deleteMany(link);
    }

    return debt;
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
    await this.debtModel.deleteMany({ userId, installments: { $exists: false } });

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
        // Total 3,000,000 — two uneven payments already made, then a
        // 3-month payoff of the remaining 2,134,000.
        installments: [
          { period: '2026-06', amount: 214000, paid: true },
          { period: '2026-07', amount: 652000, paid: true },
          { period: '2026-08', amount: 711333, paid: false },
          { period: '2026-09', amount: 711333, paid: false },
          { period: '2026-10', amount: 711334, paid: false },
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
