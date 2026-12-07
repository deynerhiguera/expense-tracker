import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { Model } from 'mongoose';
import { DebtsService, DEBT_EXPENSE_CATEGORY } from './debts.service';
import { Debt, DebtSchema } from './schemas/debt.schema';
import { Expense, ExpenseSchema } from '../expenses/schemas/expense.schema';
import { ExpensesService } from '../expenses/expenses.service';
import { UsersService } from '../users/users.service';

// Paying a debt installment must show up as an expense, and the two must stay
// in step whichever side you change.
describe('Debt installments ↔ expenses (integration)', () => {
  const userId = 'user-1';
  let mongod: MongoMemoryServer;
  let conn: mongoose.Connection;
  let debtModel: Model<Debt>;
  let expenseModel: Model<Expense>;
  let debts: DebtsService;
  let expenses: ExpensesService;
  let debtId: string;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    conn = await mongoose.createConnection(mongod.getUri()).asPromise();
    debtModel = conn.model<Debt>(Debt.name, DebtSchema);
    expenseModel = conn.model<Expense>(Expense.name, ExpenseSchema);
    debts = new DebtsService(debtModel, expenseModel, {} as UsersService);
    expenses = new ExpensesService(expenseModel, debtModel);
  });

  beforeEach(async () => {
    await debtModel.deleteMany({});
    await expenseModel.deleteMany({});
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

  const linked = () => expenseModel.find({ userId, debtId }).lean();

  it('records a paid installment as an expense on the day it was paid', async () => {
    await debts.setInstallmentPaid(debtId, userId, '2026-11', {
      paid: true,
      paidOn: new Date('2026-12-07T17:00:00.000Z'),
    });
    const [expense] = await linked();
    expect(expense).toMatchObject({
      description: 'Laptop · installment 2026-11',
      amount: 250,
      category: DEBT_EXPENSE_CATEGORY,
      paid: true,
      debtPeriod: '2026-11',
    });
    expect(expense.date.toISOString()).toBe('2026-12-07T17:00:00.000Z');
  });

  it('defaults the payment date to today at Bogotá noon', async () => {
    await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
    const [expense] = await linked();
    expect(expense.date.toISOString()).toMatch(/T17:00:00\.000Z$/);
  });

  it('never duplicates the expense when marked paid twice', async () => {
    await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
    await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
    expect(await linked()).toHaveLength(1);
  });

  it('removes the expense when the installment is marked unpaid', async () => {
    await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
    await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: false });
    expect(await linked()).toHaveLength(0);
  });

  it('marks the installment unpaid when its expense is deleted', async () => {
    await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
    const [expense] = await linked();
    await expenses.remove(expense._id.toString(), userId);
    const debt = await debtModel.findById(debtId).lean();
    expect(debt?.installments.find((i) => i.period === '2026-11')?.paid).toBe(false);
  });

  it('syncs expenses when the whole schedule is replaced (edit form, MCP)', async () => {
    const debt = await debtModel.findById(debtId).lean();
    const installments = debt!.installments.map((i) => ({
      ...i,
      paid: i.period !== '2027-01',
    }));
    await debts.update(debtId, userId, { installments });
    expect((await linked()).map((e) => e.debtPeriod).sort()).toEqual(['2026-11', '2026-12']);

    await debts.update(debtId, userId, {
      installments: installments.map((i) => ({ ...i, paid: i.period === '2026-12' })),
    });
    expect((await linked()).map((e) => e.debtPeriod)).toEqual(['2026-12']);
  });

  it('keeps paid expenses but detaches them when the debt is deleted', async () => {
    await debts.setInstallmentPaid(debtId, userId, '2026-11', { paid: true });
    await debts.remove(debtId, userId);
    const all = await expenseModel.find({ userId }).lean();
    expect(all).toHaveLength(1);
    expect(all[0].debtId).toBeUndefined();
  });
});
