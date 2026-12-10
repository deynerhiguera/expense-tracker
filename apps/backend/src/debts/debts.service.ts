import {
  ConflictException,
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
import { addMonths, dayInMonth, localNoon } from '../common/dates';
import {
  DEBT_EXPENSE_CATEGORY,
  installmentDescription,
} from './installment-expenses';

interface InstallmentSeed {
  period: string;
  amount: number;
  paid: boolean;
}

export { DEBT_EXPENSE_CATEGORY };

// Due day of an installment: its month plus the debt's payment day (clamped
// to the month's last day), at Bogotá noon like every stored date.
export const installmentDueDate = (period: string, paymentDay: number): Date =>
  localNoon(dayInMonth(period, paymentDay));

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

  async create(userId: string, dto: CreateDebtDto) {
    const installments = uniformInstallments(
      dto.monthlyAmount,
      dto.totalMonths,
      dto.startMonth,
    );
    const debt = await this.debtModel.create({
      name: dto.name,
      paymentDay: dto.paymentDay,
      installments,
      userId,
    });
    await this.syncInstallmentExpenses(debt);
    return debt;
  }

  // All debts, archived ones included (the client splits them), each with
  // the date of its last payment: the latest paid installment expense, or,
  // when none is linked (payments recorded before expenses were linked), the
  // due day of the last paid installment.
  async findAll(userId: string) {
    const debts = await this.debtModel.find({ userId }).sort({ createdAt: 1 });
    const latest = await this.expenseModel.aggregate<{
      _id: string;
      date: Date;
    }>([
      {
        $match: {
          userId,
          paid: true,
          debtId: { $in: debts.map((d) => d._id.toString()) },
        },
      },
      { $group: { _id: '$debtId', date: { $max: '$date' } } },
    ]);
    const paidOn = new Map(latest.map((l) => [l._id, l.date]));

    return debts.map((debt) => {
      const fromExpense = paidOn.get(debt._id.toString());
      const lastPaid = debt.installments.filter((i) => i.paid).at(-1);
      return {
        ...debt.toObject(),
        lastPaymentDate:
          fromExpense ??
          (lastPaid
            ? installmentDueDate(lastPaid.period, debt.paymentDay)
            : null),
        lastPaymentSource: fromExpense
          ? 'expense'
          : lastPaid
            ? 'due-date'
            : null,
      };
    });
  }

  private async findEditable(id: string, userId: string) {
    const debt = await this.debtModel.findOne({ _id: id, userId });
    if (!debt) throw new NotFoundException('Debt not found');
    if (debt.archivedAt) {
      throw new ConflictException(
        'This debt is archived. Restore it on the debts page to change it.',
      );
    }
    return debt;
  }

  // Replacing the schedule (edit form, MCP) keeps the mirrored expenses in
  // step: names, amounts and paid states follow the installments, a new
  // payment day moves the unpaid ones, and a dropped installment loses its
  // expense.
  async update(id: string, userId: string, dto: UpdateDebtDto) {
    const before = await this.findEditable(id, userId);

    const debt = await this.debtModel.findOneAndUpdate(
      { _id: id, userId },
      dto,
      {
        returnDocument: 'after',
      },
    );
    if (!debt) return null;

    const wasPaid = new Map(before.installments.map((i) => [i.period, i.paid]));
    await this.syncInstallmentExpenses(debt, {
      redateUnpaid: debt.paymentDay !== before.paymentDay,
      // Installments this edit marks paid get their expense even if they
      // had none.
      createPaid: debt.installments
        .filter((i) => i.paid && !wasPaid.get(i.period))
        .map((i) => i.period),
    });
    const now = new Set(debt.installments.map((i) => i.period));
    const dropped = before.installments
      .map((i) => i.period)
      .filter((p) => !now.has(p));
    if (dropped.length > 0) {
      await this.expenseModel.deleteMany({
        userId,
        debtId: id,
        debtPeriod: { $in: dropped },
      });
    }
    return debt;
  }

  // Mark one installment paid/unpaid. Its expense follows: paid or unpaid,
  // never deleted, and it keeps its date (the installment's due day).
  async setInstallmentPaid(
    id: string,
    userId: string,
    period: string,
    dto: SetInstallmentPaidDto,
  ) {
    const debt = await this.findEditable(id, userId);

    const installment = debt.installments.find((i) => i.period === period);
    if (!installment) throw new NotFoundException('Installment not found');

    installment.paid = dto.paid;
    debt.markModified('installments');
    await debt.save();

    await this.syncInstallmentExpenses(debt, {
      periods: [period],
      createPaid: [period],
    });
    return debt;
  }

  // Upsert the expense that mirrors each installment, keyed by debt + period,
  // so it is never duplicated. A new expense is dated on the installment's
  // due day (Bogotá noon), so it counts in its own month whether or not it
  // has been paid. Existing dates are left alone unless `redateUnpaid` (the
  // payment day changed), which moves the unpaid ones only.
  //
  // A paid installment with no expense is only given one when it was just
  // marked paid (`createPaid`). Older paid installments without one were
  // usually recorded by hand under another name; creating it here would
  // count that payment twice.
  private async syncInstallmentExpenses(
    debt: Debt,
    opts: {
      periods?: string[];
      redateUnpaid?: boolean;
      createPaid?: string[];
    } = {},
  ) {
    const userId = debt.userId;
    const debtId = debt._id.toString();
    const installments = opts.periods
      ? debt.installments.filter((i) => opts.periods!.includes(i.period))
      : debt.installments;
    if (installments.length === 0) return;

    await this.expenseModel.bulkWrite(
      installments.map((inst) => {
        const date = installmentDueDate(inst.period, debt.paymentDay);
        const redate = opts.redateUnpaid && !inst.paid;
        return {
          updateOne: {
            filter: { userId, debtId, debtPeriod: inst.period },
            update: {
              $set: {
                description: installmentDescription(debt.name, inst.period),
                amount: inst.amount,
                category: DEBT_EXPENSE_CATEGORY,
                paid: inst.paid,
                ...(redate ? { date } : {}),
              },
              ...(redate ? {} : { $setOnInsert: { date } }),
            },
            upsert: !inst.paid || (opts.createPaid ?? []).includes(inst.period),
          },
        };
      }),
      { ordered: false },
    );
  }

  // Deleting a debt archives it: it stays (read-only) with its paid
  // expenses still linked, so its history survives and it can be restored.
  // Its unpaid installments stop counting: their expenses are removed.
  async remove(id: string, userId: string) {
    const debt = await this.debtModel.findOne({ _id: id, userId });
    if (!debt) return null;
    if (!debt.archivedAt) {
      debt.archivedAt = new Date();
      await debt.save();
    }
    await this.expenseModel.deleteMany({ userId, debtId: id, paid: false });
    return debt;
  }

  // Undo an archive: the debt is active again and its unpaid installments
  // get their expenses back.
  async restore(id: string, userId: string) {
    const debt = await this.debtModel.findOne({ _id: id, userId });
    if (!debt) throw new NotFoundException('Debt not found');
    if (debt.archivedAt) {
      debt.archivedAt = null;
      await debt.save();
    }
    await this.syncInstallmentExpenses(debt);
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

    const created = await this.debtModel.create([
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
    for (const debt of created) await this.syncInstallmentExpenses(debt);
    this.logger.log('Seeded starter debts for admin user');
  }
}
