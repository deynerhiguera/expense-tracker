import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { Model } from 'mongoose';
import { AnalyticsService } from './analytics.service';
import { Expense, ExpenseSchema } from '../expenses/schemas/expense.schema';
import { Income, IncomeSchema } from '../income/schemas/income.schema';
import { ExpensesService } from '../expenses/expenses.service';
import { Debt, DebtSchema } from '../debts/schemas/debt.schema';
import { monthRange, resolveRange } from '../common/dates';

// Runs the real aggregation pipelines against an in-memory MongoDB, so the
// Bogotá month boundaries are checked end to end, not just in the helper.
describe('Analytics in America/Bogota time (integration)', () => {
  const userId = 'user-1';
  let mongod: MongoMemoryServer;
  let conn: mongoose.Connection;
  let expenseModel: Model<Expense>;
  let incomeModel: Model<Income>;
  let analytics: AnalyticsService;
  let expenses: ExpensesService;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    conn = await mongoose.createConnection(mongod.getUri()).asPromise();
    expenseModel = conn.model<Expense>(Expense.name, ExpenseSchema);
    incomeModel = conn.model<Income>(Income.name, IncomeSchema);
    analytics = new AnalyticsService(expenseModel, incomeModel);
    expenses = new ExpensesService(expenseModel, conn.model<Debt>(Debt.name, DebtSchema));

    const expense = (description: string, amount: number, date: string) => ({
      userId,
      description,
      amount,
      category: 'Food',
      date,
      paid: true,
    });
    await expenseModel.create([
      // Calendar-day entries, as the app sends them: stored at noon Bogotá.
      expense('Nov 30 lunch', 100, '2026-11-30'),
      expense('Dec 1 groceries', 200, '2026-12-01'),
      expense('Dec 15 gym', 300, '2026-12-15'),
      // 23:00 Bogotá on the last day of December = 04:00 UTC on Jan 1.
      expense('New Year dinner', 400, '2026-12-31T23:00:00-05:00'),
      expense('Jan 1 coffee', 500, '2027-01-01'),
    ]);
    await incomeModel.create([
      { userId, source: 'Salary', amount: 5000, date: '2026-12-01' },
      { userId, source: 'Bonus', amount: 1000, date: '2027-01-01' },
    ]);
  });

  afterAll(async () => {
    await conn?.close();
    await mongod?.stop();
  });

  it('stores calendar days at noon Bogotá', async () => {
    const doc = await expenseModel.findOne({ description: 'Dec 1 groceries' });
    expect(doc?.date.toISOString()).toBe('2026-12-01T17:00:00.000Z');
  });

  it('summarizes a full month with a single-month period', async () => {
    const summary = await analytics.getSummary(
      userId,
      resolveRange({ from: '2026-12-01', to: '2026-12-31' }),
    );
    expect(summary).toMatchObject({
      period: '2026-12',
      from: '2026-12-01',
      to: '2026-12-31',
      // Dec 1 + Dec 15 + Dec 31 at 23:00; not Nov 30, not Jan 1.
      expenses: 900,
      income: 5000,
      count: 3,
    });
  });

  it('labels and sums a range that crosses months', async () => {
    const summary = await analytics.getSummary(
      userId,
      resolveRange({ from: '2026-11-30', to: '2027-01-01' }),
    );
    expect(summary.period).toBe('2026-11-30 to 2027-01-01');
    expect(summary.expenses).toBe(1500);
    expect(summary.income).toBe(6000);
  });

  it('counts 23:00 Bogotá on Dec 31 in December, not January', async () => {
    const january = await analytics.getSummary(
      userId,
      resolveRange({ from: '2027-01-01', to: '2027-01-31' }),
    );
    expect(january.expenses).toBe(500);

    const trend = await analytics.getMonthlyTrend(
      userId,
      3,
      new Date('2027-01-10T15:00:00.000Z'),
    );
    expect(trend).toEqual([
      { month: '2026-11', expenses: 100, income: 0 },
      { month: '2026-12', expenses: 900, income: 5000 },
      { month: '2027-01', expenses: 500, income: 1000 },
    ]);
  });

  it('groups by category over a Bogotá month', async () => {
    const rows = await analytics.getExpensesByCategory(
      userId,
      monthRange('2026-12'),
    );
    expect(rows).toEqual([
      expect.objectContaining({ _id: 'Food', amount: 900, count: 3 }),
    ]);
  });

  it('computes the monthly total from a day inside the month', async () => {
    const total = await expenses.getMonthlyTotal(
      userId,
      monthRange('2026-12-31'),
    );
    expect(total.total).toBe(900);
  });
});
