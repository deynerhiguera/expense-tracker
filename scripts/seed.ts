/* eslint-disable no-console */
import 'dotenv/config';
import mongoose from 'mongoose';
// Day keys are Bogotá calendar days, stored at noon local time.
import { localNoon } from '../apps/backend/src/common/dates.ts';

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('MONGODB_URI is required');
  process.exit(1);
}

interface ExpenseSeed {
  description: string;
  amount: number;
  category: string;
  date: string;
  paid: boolean;
}

const expenses: ExpenseSeed[] = [
  { description: 'Motorcycle loan July', amount: 150000, category: 'Motorcycle', date: '2026-07-24', paid: false },
  { description: 'Mobile data', amount: 40000, category: 'Housing', date: '2026-07-20', paid: false },
  { description: 'Cooperative loan July', amount: 173000, category: 'Debts', date: '2026-07-20', paid: false },
  { description: 'Cooperative personal loan', amount: 150000, category: 'Debts', date: '2026-07-04', paid: true },
  { description: 'University', amount: 520000, category: 'Debts', date: '2026-07-02', paid: true },
  { description: 'Claude', amount: 75000, category: 'Work', date: '2026-07-02', paid: true },
  { description: 'Gym July', amount: 120000, category: 'Personal growth', date: '2026-07-01', paid: true },
  { description: "Slendy's loan", amount: 930000, category: 'Motorcycle', date: '2026-07-01', paid: false },
  { description: 'Monthly cleaning supplies', amount: 160000, category: 'Housing', date: '2026-07-01', paid: false },
  { description: 'Cooperative loan June', amount: 130000, category: 'Motorcycle', date: '2026-07-01', paid: true },
  { description: 'PILA', amount: 500000, category: 'Work', date: '2026-07-01', paid: false },
  { description: 'Gym June', amount: 120000, category: 'Personal growth', date: '2026-06-20', paid: false },
  { description: 'Mobile data', amount: 40000, category: 'Debts', date: '2026-06-20', paid: false },
  { description: 'Minimax', amount: 35000, category: 'Work', date: '2026-06-16', paid: false },
  { description: 'Loan from cooperative', amount: 172000, category: 'Debts', date: '2026-06-16', paid: false },
  { description: "Dad's birthday", amount: 150000, category: 'Entertainment', date: '2026-06-07', paid: true },
  { description: 'Loan from cooperative', amount: 244000, category: 'Motorcycle', date: '2026-06-04', paid: true },
  { description: 'Loan from motorcycle', amount: 600000, category: 'Motorcycle', date: '2026-06-04', paid: false },
  { description: 'Monthly cleaning supplies', amount: 160000, category: 'Housing', date: '2026-06-02', paid: true },
  { description: "Angie's loan", amount: 250000, category: 'Housing', date: '2026-06-02', paid: true },
  { description: "Aunt's loan", amount: 124000, category: 'Debts', date: '2026-06-02', paid: true },
  { description: 'Mobile data', amount: 30000, category: 'Debts', date: '2026-06-02', paid: true },
  { description: "Slendy's loan", amount: 300000, category: 'Debts', date: '2026-06-02', paid: true },
  { description: "My Aunt's small loan", amount: 21000, category: 'Debts', date: '2026-06-02', paid: true },
  { description: 'Motorcycle oil change', amount: 64000, category: 'Motorcycle', date: '2026-06-02', paid: true },
  { description: 'PILA', amount: 600000, category: 'Work', date: '2026-06-02', paid: true },
  { description: 'Claude pro', amount: 75000, category: 'Work', date: '2026-06-02', paid: true },
  { description: 'Monthly payment', amount: 70000, category: 'Housing', date: '2026-02-01', paid: false },
  { description: 'Food', amount: 1000000, category: 'Personal growth', date: '2026-01-31', paid: false },
  { description: 'Loan from motorcycle', amount: 178000, category: 'Motorcycle', date: '2026-01-26', paid: true },
  { description: 'Loan from the cooperative', amount: 172000, category: 'Personal growth', date: '2026-01-20', paid: true },
  { description: 'Spotify', amount: 10000, category: 'Housing', date: '2026-01-20', paid: true },
  { description: 'Mobile data', amount: 20000, category: 'Housing', date: '2026-01-20', paid: true },
  { description: 'Gym', amount: 60000, category: 'Personal growth', date: '2026-01-20', paid: true },
  { description: 'Loan from Addi', amount: 1000000, category: 'Motorcycle', date: '2026-01-18', paid: true },
  { description: 'Monthly payment', amount: 70000, category: 'Housing', date: '2026-01-01', paid: true },
  { description: 'Tony', amount: 40000, category: 'Housing', date: '2026-01-01', paid: false },
  { description: 'Loan from motorcycle', amount: 178000, category: 'Motorcycle', date: '2025-12-25', paid: true },
  { description: 'Icloud', amount: 4000, category: 'Housing', date: '2025-12-24', paid: true },
  { description: 'Loan from the cooperative', amount: 172000, category: 'Personal growth', date: '2025-12-20', paid: true },
  { description: 'Gym', amount: 60000, category: 'Personal growth', date: '2025-12-20', paid: true },
  { description: 'Spotify', amount: 10000, category: 'Housing', date: '2025-12-20', paid: true },
  { description: 'Mobile data', amount: 20000, category: 'Housing', date: '2025-12-19', paid: true },
  { description: 'Loan from Addi', amount: 1000000, category: 'Motorcycle', date: '2025-12-18', paid: true },
  { description: 'Gym (Annuity)', amount: 100000, category: 'Personal growth', date: '2025-12-10', paid: true },
  { description: 'Icloud', amount: 4000, category: 'Housing', date: '2025-11-24', paid: true },
];

const income = [
  { source: 'Salary', amount: 5500000, date: '2026-07-01' },
  { source: 'Freelance UI', amount: 800000, date: '2026-06-15' },
  { source: 'Salary', amount: 5500000, date: '2026-06-01' },
  { source: 'Salary', amount: 5500000, date: '2026-05-01' },
];

interface CategorySeed {
  name: string;
  icon: string;
  color: string;
}

const CATEGORY_PALETTE: CategorySeed[] = [
  { name: 'Work',             icon: '💼', color: '#3b82f6' },
  { name: 'Personal growth',  icon: '🌱', color: '#10b981' },
  { name: 'Housing',          icon: '🏠', color: '#f59e0b' },
  { name: 'Motorcycle',       icon: '🏍️', color: '#8b5cf6' },
  { name: 'Debts',            icon: '💳', color: '#ef4444' },
  { name: 'Entertainment',    icon: '🎬', color: '#ec4899' },
];

const seededCategoryNames = new Set<string>(
  CATEGORY_PALETTE.map((c) => c.name.toLowerCase())
);

async function main() {
  console.log(`~ connecting to ${MONGODB_URI.replace(/:[^:@/]+@/, ':****@')}`);
  await mongoose.connect(MONGODB_URI);

  const db = mongoose.connection.db;
  if (!db) throw new Error('no db');

  console.log('// wiping existing collections...');
  await db.collection('expenses').deleteMany({});
  await db.collection('incomes').deleteMany({});
  await db.collection('categories').deleteMany({});

  console.log(`// inserting ${expenses.length} expenses...`);
  const expenseDocs = expenses.map((e) => ({
    ...e,
    date: localNoon(e.date),
    userId: 'test-user',
    createdAt: new Date(),
    updatedAt: new Date(),
    __v: 0,
  }));
  await db.collection('expenses').insertMany(expenseDocs);

  console.log(`// inserting ${income.length} income entries...`);
  const incomeDocs = income.map((i) => ({
    ...i,
    date: localNoon(i.date),
    userId: 'test-user',
    createdAt: new Date(),
    updatedAt: new Date(),
    __v: 0,
  }));
  await db.collection('incomes').insertMany(incomeDocs);

  // Also seed any categories that appear in expense data but weren't in the
  // predefined palette (with sensible defaults).
  const expenseCats = Array.from(
    new Set(
      expenses
        .map((e) => e.category.trim())
        .filter((c) => c && !seededCategoryNames.has(c.toLowerCase()))
    )
  );
  const adHocCats: CategorySeed[] = expenseCats.map((name) => ({
    name,
    icon: '📁',
    color: '#71717a',
  }));
  const allCats = [...CATEGORY_PALETTE, ...adHocCats];

  console.log(`// inserting ${allCats.length} categories...`);
  const categoryDocs = allCats.map((c) => ({
    ...c,
    userId: 'test-user',
    createdAt: new Date(),
    updatedAt: new Date(),
    __v: 0,
  }));
  await db.collection('categories').insertMany(categoryDocs);

  const unpaid = expenses.filter((e) => !e.paid).length;
  const paid = expenses.filter((e) => e.paid).length;
  const totalUnpaid = expenses.filter((e) => !e.paid).reduce((s, e) => s + e.amount, 0);
  console.log('// done.');
  console.log(`   paid: ${paid}, unpaid: ${unpaid}, total unpaid: $${totalUnpaid.toLocaleString('es-CO')}`);
  console.log(`   categories: ${allCats.length}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('seed failed:', err);
  process.exit(1);
});
