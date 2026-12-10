import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import {
  DEBT_LINK_INDEX_NAME,
  applyInstallmentExpenses,
  applyPaymentDayChange,
  planInstallmentExpenses,
  planPaymentDayChange,
} from './installment-expenses';
import { installmentDueDate } from './debts.service';

// The backfill behind scripts/migrate-debt-installment-expenses.ts, run on
// data shaped the way the old code left it: only paid installments had an
// expense (dated the day they were paid).
describe('Installment expense backfill (migration)', () => {
  const userId = 'user-1';
  let mongod: MongoMemoryServer;
  let conn: mongoose.Connection;
  let db: mongoose.mongo.Db;
  let momId: mongoose.Types.ObjectId;
  let carId: mongoose.Types.ObjectId;
  const relinkId = new mongoose.Types.ObjectId();
  const paidOn = new Date('2026-08-20T17:00:00.000Z');

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    conn = await mongoose.createConnection(mongod.getUri()).asPromise();
    db = conn.db!;
  });

  beforeEach(async () => {
    await db.dropDatabase();
    momId = new mongoose.Types.ObjectId();
    carId = new mongoose.Types.ObjectId();
    await db.collection('debts').insertMany([
      {
        _id: momId,
        userId,
        name: "Mom's cooperative",
        paymentDay: 14,
        installments: [
          { period: '2026-08', amount: 172000, paid: true },
          { period: '2026-09', amount: 172000, paid: false },
          { period: '2026-12', amount: 172000, paid: false },
        ],
      },
      {
        _id: carId,
        userId,
        name: 'Car',
        paymentDay: 31,
        installments: [
          { period: '2026-10', amount: 500, paid: true }, // lost its link
          { period: '2026-11', amount: 500, paid: true }, // no expense at all
          { period: '2027-02', amount: 500, paid: false },
        ],
      },
    ]);
    await db.collection('expenses').insertMany([
      {
        userId,
        debtId: momId.toString(),
        debtPeriod: '2026-08',
        description: "Mom's cooperative · installment 2026-08",
        amount: 172000,
        category: 'Debts',
        date: paidOn,
        paid: true,
      },
      {
        _id: relinkId,
        userId,
        description: 'Car · installment 2026-10',
        amount: 500,
        category: 'Debts',
        date: paidOn,
        paid: true,
      },
      {
        userId,
        description: 'Groceries',
        amount: 90,
        category: 'Food',
        date: paidOn,
        paid: true,
      },
    ]);
    // The index the old schema declared.
    await db
      .collection('expenses')
      .createIndex({ userId: 1, debtId: 1, debtPeriod: 1 });
  });

  afterAll(async () => {
    await conn?.close();
    await mongod?.stop();
  });

  it('plans without writing anything', async () => {
    const before = await db.collection('expenses').find({}).toArray();
    const plan = await planInstallmentExpenses(db, installmentDueDate);

    expect(plan.create.map((c) => [c.debtName, c.period])).toEqual([
      ["Mom's cooperative", '2026-09'],
      ["Mom's cooperative", '2026-12'],
      ['Car', '2027-02'],
    ]);
    expect(plan.link.map((l) => [l.period, l.expenseId.toString()])).toEqual([
      ['2026-10', relinkId.toString()],
    ]);
    expect(plan.issues.map((i) => [i.kind, i.period])).toEqual([
      ['paid-without-expense', '2026-11'],
    ]);
    expect(await db.collection('expenses').find({}).toArray()).toEqual(before);
  });

  it('creates the missing unpaid expenses, links the orphan, and leaves paid ones alone', async () => {
    const paidBefore = await db
      .collection('expenses')
      .findOne({ debtId: momId.toString(), debtPeriod: '2026-08' });

    const result = await applyInstallmentExpenses(
      db,
      await planInstallmentExpenses(db, installmentDueDate),
    );
    expect(result).toEqual({ created: 3, linked: 1, index: 'created' });

    const december = await db
      .collection('expenses')
      .findOne({ debtId: momId.toString(), debtPeriod: '2026-12' });
    expect(december).toMatchObject({
      description: "Mom's cooperative · installment 2026-12",
      amount: 172000,
      category: 'Debts',
      paid: false,
      date: new Date('2026-12-14T17:00:00.000Z'),
    });
    // Day 31 clamps to February's last day.
    const feb = await db
      .collection('expenses')
      .findOne({ debtId: carId.toString(), debtPeriod: '2027-02' });
    expect(feb?.date).toEqual(new Date('2027-02-28T17:00:00.000Z'));

    // Already-paid records: untouched, except the missing link.
    expect(
      await db.collection('expenses').findOne({ _id: paidBefore!._id }),
    ).toEqual(paidBefore);
    expect(
      await db.collection('expenses').findOne({ _id: relinkId }),
    ).toMatchObject({
      debtId: carId.toString(),
      debtPeriod: '2026-10',
      date: paidOn,
      paid: true,
    });
    // Installments are never written.
    const car = await db.collection('debts').findOne({ _id: carId });
    expect(car?.installments.map((i: { paid: boolean }) => i.paid)).toEqual([
      true,
      true,
      false,
    ]);

    const indexes = await db.collection('expenses').indexes();
    expect(indexes.map((i) => i.name)).toContain(DEBT_LINK_INDEX_NAME);
    expect(indexes.map((i) => i.name)).not.toContain(
      'userId_1_debtId_1_debtPeriod_1',
    );
  });

  it('is idempotent: a second run changes nothing', async () => {
    await applyInstallmentExpenses(
      db,
      await planInstallmentExpenses(db, installmentDueDate),
    );
    const after = await db
      .collection('expenses')
      .find({})
      .sort({ _id: 1 })
      .toArray();

    const plan = await planInstallmentExpenses(db, installmentDueDate);
    expect(plan.create).toHaveLength(0);
    expect(plan.link).toHaveLength(0);
    const again = await applyInstallmentExpenses(db, plan);
    expect(again).toEqual({ created: 0, linked: 0, index: 'exists' });
    expect(
      await db.collection('expenses').find({}).sort({ _id: 1 }).toArray(),
    ).toEqual(after);
  });

  it('applies a stale plan without duplicating', async () => {
    const plan = await planInstallmentExpenses(db, installmentDueDate);
    await applyInstallmentExpenses(db, plan);
    const count = await db.collection('expenses').countDocuments();
    const replay = await applyInstallmentExpenses(db, plan);
    expect(replay).toMatchObject({ created: 0, linked: 0 });
    expect(await db.collection('expenses').countDocuments()).toBe(count);
  });

  it('reports duplicates and keeps the old index rather than failing', async () => {
    await db.collection('expenses').insertOne({
      userId,
      debtId: momId.toString(),
      debtPeriod: '2026-08',
      description: 'copy',
      amount: 172000,
      category: 'Debts',
      date: paidOn,
      paid: true,
    });
    const plan = await planInstallmentExpenses(db, installmentDueDate);
    expect(plan.issues.map((i) => [i.kind, i.period])).toContainEqual([
      'duplicate',
      '2026-08',
    ]);
    const result = await applyInstallmentExpenses(db, plan);
    expect(result.index).toBe('skipped (duplicates)');
  });

  it('skips archived debts', async () => {
    await db
      .collection('debts')
      .updateOne({ _id: carId }, { $set: { archivedAt: new Date() } });
    const plan = await planInstallmentExpenses(db, installmentDueDate);
    expect(plan.create.map((c) => c.debtName)).toEqual([
      "Mom's cooperative",
      "Mom's cooperative",
    ]);
    expect(plan.issues).toHaveLength(0);
  });

  describe("payment-day change (Mom's cooperative 14 → 15)", () => {
    const momExpense = (period: string) =>
      db
        .collection('expenses')
        .findOne({ debtId: momId.toString(), debtPeriod: period });

    const run = async () => {
      const change = await planPaymentDayChange(
        db,
        "Mom's cooperative",
        15,
        installmentDueDate,
      );
      const plan = await planInstallmentExpenses(db, installmentDueDate, {
        [change.debtId]: change.to,
      });
      const day = await applyPaymentDayChange(db, change);
      const backfill = await applyInstallmentExpenses(db, plan);
      return { change, day, backfill };
    };

    it('moves unpaid expenses to the 15th, keeps paid dates, and creates new ones on the 15th', async () => {
      // An unpaid expense that already exists on the 14th.
      await db.collection('expenses').insertOne({
        userId,
        debtId: momId.toString(),
        debtPeriod: '2026-09',
        description: "Mom's cooperative · installment 2026-09",
        amount: 172000,
        category: 'Debts',
        date: new Date('2026-09-14T17:00:00.000Z'),
        paid: false,
      });

      const { change, day } = await run();
      expect(change).toMatchObject({ from: 14, to: 15 });
      expect(change.moves.map((m) => m.period)).toEqual(['2026-09']);
      expect(day).toEqual({ debtUpdated: 1, moved: 1 });

      expect(
        (await db.collection('debts').findOne({ _id: momId }))?.paymentDay,
      ).toBe(15);
      expect((await momExpense('2026-09'))?.date).toEqual(
        new Date('2026-09-15T17:00:00.000Z'),
      );
      expect((await momExpense('2026-12'))?.date).toEqual(
        new Date('2026-12-15T17:00:00.000Z'),
      );
      // Paid keeps the day it was paid.
      expect((await momExpense('2026-08'))?.date).toEqual(paidOn);
    });

    it('is idempotent', async () => {
      await run();
      const before = await db
        .collection('expenses')
        .find({})
        .sort({ _id: 1 })
        .toArray();
      const { change, day, backfill } = await run();
      expect(change).toMatchObject({ from: 15, to: 15, moves: [] });
      expect(day).toEqual({ debtUpdated: 0, moved: 0 });
      expect(backfill).toMatchObject({ created: 0, linked: 0 });
      expect(
        await db.collection('expenses').find({}).sort({ _id: 1 }).toArray(),
      ).toEqual(before);
    });

    it('refuses an ambiguous or unknown name', async () => {
      await expect(
        planPaymentDayChange(db, 'Nope', 15, installmentDueDate),
      ).rejects.toThrow(/found 0/);
    });
  });
});
