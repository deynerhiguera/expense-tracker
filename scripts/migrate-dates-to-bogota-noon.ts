/* eslint-disable no-console */
// One-off migration: move expense and income dates from UTC midnight to noon
// Bogotá of the same calendar day.
//
// Before this fix the API stored a picked day "2026-12-01" as
// 2026-12-01T00:00:00.000Z, which is 19:00 on Nov 30 in Bogotá, so once
// ranges use Bogotá days every legacy record lands on the previous day. This
// rewrites each such date to localNoon("2026-12-01") = 2026-12-01T17:00:00Z.
//
// Usage (from the repo root; reads MONGODB_URI from apps/backend/.env):
//   npm run migrate:dates               # dry run (default)
//   npm run migrate:dates -- --apply    # write
//
// Safety:
// - Every run first exports both collections (Extended JSON, exact types) to
//   ~/Backups/expense-tracker/<timestamp>/ — outside the repo
//   (override with MIGRATION_BACKUP_DIR).
// - Idempotent: only dates at exactly 00:00:00.000 UTC are selected, and each
//   update is conditional on the old value, so a migrated record (now 17:00
//   UTC) is never shifted again. A marker in the `migrations` collection
//   records the run; a second --apply reports it and changes nothing.
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { localDateKey, localNoon } from '../apps/backend/src/common/dates.ts';

const MIGRATION_ID = '2026-12-bogota-noon-dates';
const COLLECTIONS = ['expenses', 'incomes'] as const;
const SAMPLE_SIZE = 5;

const apply = process.argv.includes('--apply');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: join(root, 'apps/backend/.env'), quiet: true });

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('MONGODB_URI is not set (looked in apps/backend/.env)');
  process.exit(1);
}

// Dates stored at exactly 00:00:00.000 UTC: the legacy day-only format.
const LEGACY_DATE = {
  date: { $type: 'date' },
  $expr: {
    $and: [
      { $eq: [{ $hour: '$date' }, 0] },
      { $eq: [{ $minute: '$date' }, 0] },
      { $eq: [{ $second: '$date' }, 0] },
      { $eq: [{ $millisecond: '$date' }, 0] },
    ],
  },
};

// The calendar day the user picked is the UTC date of the legacy value.
const migrated = (legacy: Date): Date => localNoon(legacy.toISOString().slice(0, 10));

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
    .collection<{ _id: string; appliedAt: Date }>('migrations')
    .findOne({ _id: MIGRATION_ID });
  if (done) {
    console.log(`  already applied at ${done.appliedAt.toISOString()}`);
  }

  await backup(db);

  let total = 0;
  for (const name of COLLECTIONS) {
    const col = db.collection(name);
    const legacy = await col.find(LEGACY_DATE).sort({ date: -1 }).toArray();
    const all = await col.countDocuments();
    total += legacy.length;
    console.log(`\n  ${name}: ${legacy.length} of ${all} need migrating`);

    for (const doc of legacy.slice(0, SAMPLE_SIZE)) {
      const before = doc.date as Date;
      const after = migrated(before);
      const label = String(doc.description ?? doc.source ?? doc._id).slice(0, 28);
      console.log(
        `    ${label.padEnd(28)} ${before.toISOString()} (${localDateKey(before)} Bogotá)` +
          ` → ${after.toISOString()} (${localDateKey(after)} Bogotá)`,
      );
    }

    if (apply && legacy.length > 0) {
      const res = await col.bulkWrite(
        legacy.map((doc) => ({
          updateOne: {
            // Conditional on the old value: never shifts a date twice.
            filter: { _id: doc._id, date: doc.date },
            update: { $set: { date: migrated(doc.date as Date) } },
          },
        })),
        { ordered: false },
      );
      console.log(`    updated ${res.modifiedCount}`);
    }
  }

  if (apply) {
    await db.collection<{ _id: string }>('migrations').updateOne(
      { _id: MIGRATION_ID },
      { $setOnInsert: { appliedAt: new Date() }, $inc: { runs: 1 }, $set: { lastRun: new Date() } },
      { upsert: true },
    );
  }
  console.log(`\n  ${apply ? 'migrated' : 'would migrate'} ${total} records`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
