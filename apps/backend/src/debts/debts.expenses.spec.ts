import { ConflictException } from '@nestjs/common';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { Model } from 'mongoose';
import { DebtsService, DEBT_EXPENSE_CATEGORY } from './debts.service';
import { Debt, DebtSchema } from './schemas/debt.schema';
import { Expense, ExpenseSchema } from '../expenses/schemas/expense.schema';
import { ExpensesService } from '../expenses/expenses.service';
import { Income, IncomeSchema } from '../income/schemas/income.schema';
import { AnalyticsService } from '../analytics/analytics.service';
import { UsersService } from '../users/users.service';
import { monthRange } from '../common/dates';

// Every debt installment is an expense in its own month, paid or not, and the
// two stay in step whichever page you change.
describe('Debt installments ↔ expenses (integration)', () => {
  const userId = 'user-1';
  let mongod: MongoMemoryServer;
  let conn: mongoose.Connection;
  let debtModel: Model<Debt>;
  let expenseModel: Model<Expense>;
  let incomeModel: Model<Income>;
  let debts: DebtsService;
  let expenses: ExpensesService;
  let analytics: AnalyticsService;
  let debtId: string;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    conn = await mongoose.createConnection(mongod.getUri()).asPromise();
    debtModel = conn.model<Debt>(Debt.name, DebtSchema);
    expenseModel = conn.model<Expense>(Expense.name, ExpenseSchema);
    incomeModel = conn.model<Income>(Income.name, IncomeSchema);
    await expenseModel.init(); // build the unique debt + period index
    debts = new DebtsService(debtModel, expenseModel, {} as UsersService);
    expenses = new ExpensesService(expenseModel, debtModel);
    analytics = new AnalyticsService(expenseModel, incomeModel);
  });

  beforeEach(async () => {
    await debtModel.deleteMany({});
    await expenseModel.deleteMany({});
    await incomeModel.deleteMany({});
    const debt = await debts.create(userId, {
      name: 'Laptop',
      monthlyAmount: 250,
      totalMonths: 3,
      startMonth: '2026-11',
      paymentDay: 5,
    });
    debtId = debt._id.toString();
  });

  afterAll(async () => {
    await conn?.close();
    await mongod?.stop();
  });

  const linked = () =>
    expenseModel.find({ userId, debtId }).sort({ debtPeriod: 1 }).lean();
  const linkedFor = async (period: string) =>
    (await linked()).filter((e) => e.debtPeriod === period);
  const installment = async (period: string) =>
    (await debtModel.findById(debtId).lean())?.installments.find(
      (i) => i.period === period,
    );

  it('shows an unpaid installment as an unpaid expense on its due day', async () => {
    const all = await linked();
    expect(all.map((e) => e.debtPeriod)).toEqual([
      '2026-11',
      '2026-12',
      '2027-01',
    ]);
    expect(all[0]).toMatchObject({
      description: 'Laptop · installment 2026-11',
      amount: 250,
      category: DEBT_EXPENSE_CATEGORY,
      paid: false,
    });
    // 2026-11-05 at noon Bogotá (UTC−5).
    expect(all[0].date.toISOString()).toBe('2026-11-05T17:00:00.000Z');
  });

  it('marks the installment paid when its expense is paid on the expenses page', async () => {
    const [expense] = await linkedFor('2026-11');
    await expenses.update(expense._id.toString(), userId, { paid: true });
    expect((await installment('2026-11'))?.paid).toBe(true);
    expect((await installment('2026-12'))?.paid).toBe(false);
  });

  it('marks the expense paid when the installment is paid on the debts page, keeping its date', async () => {
    await debts.setInstallmentPaid(debtId, userId, '2026-11', {
      paid: true,
      paidOn: new Date('2026-12-07T17:00:00.000Z'),
    });
    const [expense] = await linkedFor('2026-11');
    expect(expense.paid).toBe(true);
    expect(expense.date.toISOString()).toBe('2026-11-05T17:00:00.000Z');
  });

  it('keeps the expense, as unpaid, when the installment is unpaid on the debts page', async () => {
    await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
    await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: false });
    const found = await linkedFor('2026-11');
    expect(found).toHaveLength(1);
    expect(found[0].paid).toBe(false);
  });

  it('never duplicates the expense when paid twice', async () => {
    await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
    await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
    const [expense] = await linkedFor('2026-11');
    await expenses.update(expense._id.toString(), userId, { paid: true });
    expect(await linkedFor('2026-11')).toHaveLength(1);
    expect(await linked()).toHaveLength(3);
  });

  it('rejects a second expense for the same debt + period', async () => {
    await expect(
      expenseModel.create({
        userId,
        debtId,
        debtPeriod: '2026-11',
        description: 'copy',
        amount: 250,
        category: DEBT_EXPENSE_CATEGORY,
        date: '2026-11-05',
      }),
    ).rejects.toThrow(/duplicate key/);
  });

  it('refuses to delete an installment expense on its own', async () => {
    const [expense] = await linkedFor('2026-11');
    await expect(
      expenses.remove(expense._id.toString(), userId),
    ).rejects.toThrow(ConflictException);
    expect(await linked()).toHaveLength(3);
  });

  it('syncs expenses when the whole schedule is replaced (edit form, MCP)', async () => {
    const debt = await debtModel.findById(debtId).lean();
    const installments = debt!.installments.map((i) => ({
      ...i,
      paid: i.period !== '2027-01',
    }));
    await debts.update(debtId, userId, { installments });
    expect((await linked()).map((e) => [e.debtPeriod, e.paid])).toEqual([
      ['2026-11', true],
      ['2026-12', true],
      ['2027-01', false],
    ]);

    // Drop the last installment and move the payment day.
    await debts.update(debtId, userId, {
      paymentDay: 20,
      installments: installments.slice(0, 2).map((i) => ({
        ...i,
        paid: i.period === '2026-12',
      })),
    });
    const after = await linked();
    expect(after.map((e) => [e.debtPeriod, e.paid])).toEqual([
      ['2026-11', false],
      ['2026-12', true],
    ]);
    // Unpaid moves to the new day; paid keeps its date.
    expect(after[0].date.toISOString()).toBe('2026-11-20T17:00:00.000Z');
    expect(after[1].date.toISOString()).toBe('2026-12-05T17:00:00.000Z');
  });

  describe('paid installments recorded before expenses were linked', () => {
    // As in the real data: paid, but the payment was entered by hand under
    // another description, so no linked expense exists.
    beforeEach(async () => {
      await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
      await expenseModel.deleteMany({ debtId, debtPeriod: '2026-11' });
    });
    const periods = async () => (await linked()).map((e) => e.debtPeriod);

    it('are not given an expense when the payment day changes', async () => {
      await debts.update(debtId, userId, { paymentDay: 20 });
      expect(await periods()).toEqual(['2026-12', '2027-01']);
    });

    it('are not given an expense when the debt is restored', async () => {
      await debts.remove(debtId, userId);
      await debts.restore(debtId, userId);
      expect(await periods()).toEqual(['2026-12', '2027-01']);
    });

    it('get one when marked paid again explicitly', async () => {
      await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
      expect(await periods()).toEqual(['2026-11', '2026-12', '2027-01']);
    });
  });

  describe('delete archives the debt', () => {
    beforeEach(async () => {
      await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
      await debts.remove(debtId, userId);
    });

    it('keeps the debt, marked archived, instead of removing it', async () => {
      const debt = await debtModel.findById(debtId).lean();
      expect(debt).not.toBeNull();
      expect(debt?.archivedAt).toBeInstanceOf(Date);
      expect(debt?.installments).toHaveLength(3);
    });

    it('keeps paid expenses linked and removes unpaid ones', async () => {
      const all = await linked();
      expect(all.map((e) => [e.debtPeriod, e.paid])).toEqual([
        ['2026-11', true],
      ]);
    });

    it('is read-only while archived', async () => {
      await expect(
        debts.setInstallmentPaid(debtId, userId, '2026-12', { paid: true }),
      ).rejects.toThrow(ConflictException);
      await expect(
        debts.update(debtId, userId, { paymentDay: 9 }),
      ).rejects.toThrow(ConflictException);
      const [paid] = await linked();
      await expect(
        expenses.update(paid._id.toString(), userId, { paid: false }),
      ).rejects.toThrow(ConflictException);
    });

    it('restores the debt and its unpaid installment expenses', async () => {
      await debts.restore(debtId, userId);
      expect((await debtModel.findById(debtId).lean())?.archivedAt).toBeNull();
      expect((await linked()).map((e) => [e.debtPeriod, e.paid])).toEqual([
        ['2026-11', true],
        ['2026-12', false],
        ['2027-01', false],
      ]);
    });

    it('still lists the archived debt', async () => {
      const all = await debts.findAll(userId);
      expect(all).toHaveLength(1);
      expect(all[0].archivedAt).toBeInstanceOf(Date);
    });
  });

  describe('last payment date', () => {
    it('is the latest paid installment expense', async () => {
      await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
      await debts.setInstallmentPaid(debtId, userId, '2026-12', { paid: true });
      const [debt] = await debts.findAll(userId);
      expect(debt.lastPaymentDate?.toISOString()).toBe(
        '2026-12-05T17:00:00.000Z',
      );
      expect(debt.lastPaymentSource).toBe('expense');
    });

    it('falls back to the last paid installment due day when no expense is linked', async () => {
      await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
      await expenseModel.updateMany(
        { debtId },
        { $unset: { debtId: '', debtPeriod: '' } },
      );
      const [debt] = await debts.findAll(userId);
      expect(debt.lastPaymentDate?.toISOString()).toBe(
        '2026-11-05T17:00:00.000Z',
      );
      expect(debt.lastPaymentSource).toBe('due-date');
    });

    it('is empty when nothing is paid', async () => {
      const [debt] = await debts.findAll(userId);
      expect(debt.lastPaymentDate).toBeNull();
    });
  });

  it("includes Mom's cooperative 2026-12 as unpaid in December's summary", async () => {
    const mom = await debts.create(userId, {
      name: "Mom's cooperative",
      monthlyAmount: 172000,
      totalMonths: 24,
      startMonth: '2025-05',
      paymentDay: 14,
    });
    // Paid through 2026-08, as in the real data.
    for (const inst of mom.installments.filter((i) => i.period <= '2026-08')) {
      await debts.setInstallmentPaid(mom._id.toString(), userId, inst.period, {
        paid: true,
      });
    }
    await incomeModel.create({
      userId,
      source: 'Salary',
      amount: 3_000_000,
      date: '2026-12-01',
    });

    const summary = await analytics.getSummary(userId, monthRange('2026-12'));
    // Mom's 2026-12 (172,000) + Laptop 2026-12 (250), both unpaid.
    expect(summary).toMatchObject({
      period: '2026-12',
      income: 3_000_000,
      expenses: 172_250,
      paid: 0,
      unpaid: 172_250,
      count: 2,
      balance: 3_000_000 - 172_250,
    });

    const [december] = await expenseModel
      .find({ userId, debtId: mom._id.toString(), debtPeriod: '2026-12' })
      .lean();
    expect(december.date.toISOString()).toBe('2026-12-14T17:00:00.000Z');
    expect(december.paid).toBe(false);

    const trend = await analytics.getMonthlyTrend(
      userId,
      1,
      new Date('2026-12-10T17:00:00.000Z'),
    );
    expect(trend).toEqual([
      { month: '2026-12', expenses: 172_250, income: 3_000_000 },
    ]);
  });
});
