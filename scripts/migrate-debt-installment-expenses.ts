/* eslint-disable no-console */
// One-off migration: give every debt installment its expense.
//
// Before this fix an installment only got an expense once it was marked paid
// (and lost it when un-paid), so unpaid installments, overdue ones included,
// were missing from the expenses page, the month summaries and the MCP tools.
// This creates an unpaid "Debts" expense, dated on the installment's due day
// at Bogotá noon, for every unpaid installment that has none.
//
// Paid installments and their expenses are left as they are. The one
// exception: a paid installment whose expense lost its debt link (exactly one
// unlinked "Debts" expense with the same description and amount) gets the
// link back. Anything else odd (a paid installment with no expense, a linked
// expense whose paid state disagrees, duplicates) is only reported.
//
// Archived (deleted) debts are skipped: they keep only their paid history.
//
// Optionally it also moves one debt to a new payment day first
// (--payment-day "<exact debt name>=<day>"): the debt's paymentDay changes,
// its unpaid installment expenses move to the new day, paid ones keep their
// date, and the expenses created below land on the new day.
//
// Finally it replaces the old debt-link index with a unique one, so the
// database itself refuses a second expense for the same debt + period.
//
// Usage (from the repo root; reads MONGODB_URI from apps/backend/.env):
//   npm run migrate:debt-expenses               # dry run (default)
//   npm run migrate:debt-expenses -- --apply    # write
//   npm run migrate:debt-expenses -- --payment-day "Mom's cooperative=15" [--apply]
//
// Safety:
// - Every run first exports `debts` and `expenses` (Extended JSON, exact
//   types) to ~/Backups/expense-tracker/<timestamp>-<id>/ — outside the repo
//   (override with MIGRATION_BACKUP_DIR).
// - Idempotent: creates are upserts keyed on debt + period that only set
//   fields on insert, links only touch still-unlinked expenses, and the plan
//   is recomputed from the data each run, so a second --apply finds nothing
//   to do. A marker in the `migrations` collection records each run.
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { dayInMonth, localDateKey, localNoon } from '../apps/backend/src/common/dates.ts';
import {
  applyInstallmentExpenses,
  applyPaymentDayChange,
  planInstallmentExpenses,
  planPaymentDayChange,
} from '../apps/backend/src/debts/installment-expenses.ts';

const MIGRATION_ID = '2026-12-debt-installment-expenses';
const COLLECTIONS = ['debts', 'expenses'] as const;

const apply = process.argv.includes('--apply');

// --payment-day "Name=15"
const paymentDayArg = (() => {
  const i = process.argv.indexOf('--payment-day');
  if (i === -1) return null;
  const m = /^(.+)=(\d{1,2})$/.exec(process.argv[i + 1] ?? '');
  if (!m) {
    console.error('--payment-day expects "<exact debt name>=<day>"');
    process.exit(1);
  }
  return { name: m[1], day: Number(m[2]) };
})();
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: join(root, 'apps/backend/.env'), quiet: true });

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('MONGODB_URI is not set (looked in apps/backend/.env)');
  process.exit(1);
}

// Same rule as DebtsService.installmentDueDate.
const dueDate = (period: string, paymentDay: number): Date =>
  localNoon(dayInMonth(period, paymentDay));

const cop = (n: number) => n.toLocaleString('es-CO');

async function backup(db: mongoose.mongo.Db): Promise<string> {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const base = process.env.MIGRATION_BACKUP_DIR ?? join(homedir(), 'Backups', 'expense-tracker');
  const dir = join(base, `${stamp}-${MIGRATION_ID}`);
  mkdirSync(dir, { recursive: true });
  for (const name of COLLECTIONS) {
    const docs = await db.collection(name).find({}).toArray();
    const file = join(dir, `${name}.json`);
    writeFileSync(file, mongoose.mongo.BSON.EJSON.stringify(docs, { relaxed: false }, 2));
    console.log(`  backup  ${name}: ${docs.length} documents → ${file}`);
  }
  return dir;
}

async function main(): Promise<void> {
  console.log(`${MIGRATION_ID} — ${apply ? 'APPLY' : 'DRY RUN (pass --apply to write)'}`);
  await mongoose.connect(uri!);
  const db = mongoose.connection.db!;

  const done = await db
    .collection<{ _id: string; appliedAt: Date; runs: number }>('migrations')
    .findOne({ _id: MIGRATION_ID });
  if (done) {
    console.log(`  already applied at ${done.appliedAt.toISOString()} (${done.runs} runs)`);
  }

  await backup(db);

  const dayChange = paymentDayArg
    ? await planPaymentDayChange(db, paymentDayArg.name, paymentDayArg.day, dueDate)
    : null;
  if (dayChange) {
    console.log(
      `\n  payment day: ${dayChange.debtName} ${dayChange.from} → ${dayChange.to}` +
        (dayChange.from === dayChange.to ? ' (already set)' : ''),
    );
    console.log(`    unpaid expenses to move: ${dayChange.moves.length}`);
    for (const m of dayChange.moves) {
      console.log(`      ${m.period}  ${localDateKey(m.from)} → ${localDateKey(m.to)}`);
    }
    console.log('    paid expenses keep their date');
  }

  const plan = await planInstallmentExpenses(
    db,
    dueDate,
    dayChange ? { [dayChange.debtId]: dayChange.to } : {},
  );
  const today = localDateKey(new Date());
  console.log(`\n  ${plan.installments} installments checked`);

  // Count per debt and month.
  console.log(`\n  unpaid installments with no expense: ${plan.create.length}`);
  const byDebt = new Map<string, typeof plan.create>();
  for (const c of plan.create) byDebt.set(c.debtName, [...(byDebt.get(c.debtName) ?? []), c]);
  for (const [name, rows] of byDebt) {
    const total = rows.reduce((s, r) => s + r.amount, 0);
    console.log(`\n    ${name} — ${rows.length} expenses, ${cop(total)} COP`);
    for (const r of rows) {
      const day = localDateKey(r.date);
      const overdue = day < today ? '  overdue' : '';
      console.log(`      ${r.period}  due ${day}  ${cop(r.amount).padStart(10)}${overdue}`);
    }
  }

  console.log(`\n  paid installments to re-link to their expense: ${plan.link.length}`);
  for (const l of plan.link) {
    console.log(`    ${l.debtName} ${l.period} → expense ${l.expenseId.toString()}`);
  }

  console.log(`\n  reported, not changed: ${plan.issues.length}`);
  for (const i of plan.issues) {
    console.log(`    [${i.kind}] ${i.debtName} ${i.period}: ${i.detail}`);
  }

  if (apply) {
    if (dayChange) {
      const d = await applyPaymentDayChange(db, dayChange);
      console.log(`\n  payment day updated: ${d.debtUpdated}, expenses moved: ${d.moved}`);
    }
    const res = await applyInstallmentExpenses(db, plan);
    console.log(`\n  created ${res.created}, linked ${res.linked}, unique index: ${res.index}`);
    await db.collection<{ _id: string }>('migrations').updateOne(
      { _id: MIGRATION_ID },
      { $setOnInsert: { appliedAt: new Date() }, $inc: { runs: 1 }, $set: { lastRun: new Date() } },
      { upsert: true },
    );
  } else {
    console.log(
      `\n  would create ${plan.create.length} and link ${plan.link.length}; ` +
        'would also make the debt + period index unique',
    );
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
