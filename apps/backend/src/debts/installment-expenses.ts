// Every debt installment is mirrored by exactly one expense, linked by
// userId + debtId + debtPeriod. This file holds the pieces shared by
// DebtsService and the one-off backfill (scripts/migrate-debt-installment-
// expenses.ts), so it has no runtime imports: the script runs it with plain
// Node type stripping, which can't resolve extensionless relative imports.
// Anything date-related is passed in by the caller.
import type { mongo } from 'mongoose';

// Expenses that mirror an installment land in this category.
export const DEBT_EXPENSE_CATEGORY = 'Debts';

export const installmentDescription = (debtName: string, period: string) =>
  `${debtName} · installment ${period}`;

// One expense per debt + period: the backfill creates this index (dropping
// the old non-unique one), and the Expense schema declares it.
export const DEBT_LINK_INDEX_NAME = 'debt_installment_unique';
export const DEBT_LINK_INDEX_KEY = {
  userId: 1,
  debtId: 1,
  debtPeriod: 1,
} as const;
export const DEBT_LINK_INDEX_OPTIONS = {
  name: DEBT_LINK_INDEX_NAME,
  unique: true,
  partialFilterExpression: { debtId: { $exists: true } },
};
const LEGACY_LINK_INDEX_NAME = 'userId_1_debtId_1_debtPeriod_1';

// ---------- backfill ----------

/** Due date of an installment: its month + the debt's payment day, Bogotá noon. */
export type DueDateFn = (period: string, paymentDay: number) => Date;

interface RawInstallment {
  period: string;
  amount: number;
  paid?: boolean;
}

interface RawDebt {
  _id: mongo.ObjectId;
  userId: string;
  name: string;
  paymentDay: number;
  installments?: RawInstallment[];
}

interface RawExpense {
  _id: mongo.ObjectId;
  userId: string;
  description: string;
  amount: number;
  category: string;
  paid?: boolean;
  debtId?: string;
  debtPeriod?: string;
}

interface Target {
  userId: string;
  debtId: string;
  debtName: string;
  period: string;
  amount: number;
}

export interface CreateAction extends Target {
  date: Date;
}

export interface LinkAction extends Target {
  expenseId: mongo.ObjectId;
}

export type IssueKind =
  | 'paid-without-expense' // installment paid, no expense found to link
  | 'ambiguous-link' // installment paid, several unlinked expenses match
  | 'paid-mismatch' // linked expense's paid state differs from the installment
  | 'duplicate'; // more than one expense linked to the same debt + period

export interface Issue extends Target {
  kind: IssueKind;
  detail: string;
}

export interface BackfillPlan {
  create: CreateAction[]; // unpaid installments with no expense
  link: LinkAction[]; // paid installments whose expense lost its link
  issues: Issue[]; // reported only, never written
  installments: number;
}

const linkKey = (userId: string, debtId: string, period: string) =>
  `${userId}|${debtId}|${period}`;

/** Reads debts and expenses and works out what is missing. Writes nothing. */
export async function planInstallmentExpenses(
  db: mongo.Db,
  dueDate: DueDateFn,
): Promise<BackfillPlan> {
  const debts = await db.collection<RawDebt>('debts').find({}).toArray();
  const expenses = db.collection<RawExpense>('expenses');

  const linked = new Map<string, RawExpense[]>();
  for (const e of await expenses
    .find({ debtId: { $exists: true } })
    .toArray()) {
    const key = linkKey(e.userId, e.debtId!, e.debtPeriod ?? '');
    linked.set(key, [...(linked.get(key) ?? []), e]);
  }

  // Unlinked "Debts" expenses, by user + description + amount: candidates to
  // re-link to a paid installment.
  const unlinked = new Map<string, RawExpense[]>();
  for (const e of await expenses
    .find({ debtId: { $exists: false }, category: DEBT_EXPENSE_CATEGORY })
    .toArray()) {
    const key = `${e.userId}|${e.description}|${e.amount}`;
    unlinked.set(key, [...(unlinked.get(key) ?? []), e]);
  }

  const plan: BackfillPlan = {
    create: [],
    link: [],
    issues: [],
    installments: 0,
  };
  const claimed = new Set<string>();

  for (const debt of debts) {
    const debtId = debt._id.toString();
    for (const inst of debt.installments ?? []) {
      plan.installments++;
      const paid = Boolean(inst.paid);
      const target: Target = {
        userId: debt.userId,
        debtId,
        debtName: debt.name,
        period: inst.period,
        amount: inst.amount,
      };
      const existing =
        linked.get(linkKey(debt.userId, debtId, inst.period)) ?? [];

      if (existing.length > 1) {
        plan.issues.push({
          ...target,
          kind: 'duplicate',
          detail: `${existing.length} linked expenses: ${existing.map((e) => e._id.toString()).join(', ')}`,
        });
        continue;
      }
      if (existing.length === 1) {
        if (Boolean(existing[0].paid) !== paid) {
          plan.issues.push({
            ...target,
            kind: 'paid-mismatch',
            detail: `installment ${paid ? 'paid' : 'unpaid'}, expense ${existing[0]._id.toString()} ${existing[0].paid ? 'paid' : 'unpaid'}`,
          });
        }
        continue;
      }

      if (!paid) {
        plan.create.push({
          ...target,
          date: dueDate(inst.period, debt.paymentDay),
        });
        continue;
      }

      const candidates = (
        unlinked.get(
          `${debt.userId}|${installmentDescription(debt.name, inst.period)}|${inst.amount}`,
        ) ?? []
      ).filter((e) => !claimed.has(e._id.toString()));
      if (candidates.length === 1) {
        claimed.add(candidates[0]._id.toString());
        plan.link.push({ ...target, expenseId: candidates[0]._id });
      } else {
        plan.issues.push({
          ...target,
          kind:
            candidates.length === 0 ? 'paid-without-expense' : 'ambiguous-link',
          detail:
            candidates.length === 0
              ? 'paid, but no expense records it (left as is)'
              : `${candidates.length} unlinked expenses match (left as is)`,
        });
      }
    }
  }
  return plan;
}

export interface BackfillResult {
  created: number;
  linked: number;
  index: 'created' | 'exists' | 'skipped (duplicates)';
}

/**
 * Applies a plan. Idempotent: creates are upserts keyed on the link that only
 * set fields on insert, and links only touch expenses that are still unlinked.
 * Then swaps the old non-unique link index for the unique one, unless
 * duplicates would make that fail.
 */
export async function applyInstallmentExpenses(
  db: mongo.Db,
  plan: BackfillPlan,
  now: Date = new Date(),
): Promise<BackfillResult> {
  const expenses = db.collection('expenses');
  let created = 0;
  let linked = 0;

  if (plan.create.length > 0) {
    const res = await expenses.bulkWrite(
      plan.create.map((c) => ({
        updateOne: {
          filter: { userId: c.userId, debtId: c.debtId, debtPeriod: c.period },
          update: {
            $setOnInsert: {
              userId: c.userId,
              debtId: c.debtId,
              debtPeriod: c.period,
              description: installmentDescription(c.debtName, c.period),
              amount: c.amount,
              category: DEBT_EXPENSE_CATEGORY,
              date: c.date,
              paid: false,
              yearly: false,
              createdAt: now,
              updatedAt: now,
              __v: 0,
            },
          },
          upsert: true,
        },
      })),
      { ordered: false },
    );
    created = res.upsertedCount;
  }

  if (plan.link.length > 0) {
    const res = await expenses.bulkWrite(
      plan.link.map((l) => ({
        updateOne: {
          filter: { _id: l.expenseId, debtId: { $exists: false } },
          update: { $set: { debtId: l.debtId, debtPeriod: l.period } },
        },
      })),
      { ordered: false },
    );
    linked = res.modifiedCount;
  }

  return { created, linked, index: await ensureUniqueLinkIndex(db) };
}

async function ensureUniqueLinkIndex(
  db: mongo.Db,
): Promise<BackfillResult['index']> {
  const expenses = db.collection('expenses');
  // indexes() throws if the collection doesn't exist yet.
  let indexes: { name?: string }[] = [];
  try {
    indexes = await expenses.indexes();
  } catch {
    indexes = [];
  }
  if (indexes.some((i) => i.name === DEBT_LINK_INDEX_NAME)) return 'exists';

  const dupes = await expenses
    .aggregate([
      { $match: { debtId: { $exists: true } } },
      {
        $group: {
          _id: { u: '$userId', d: '$debtId', p: '$debtPeriod' },
          n: { $sum: 1 },
        },
      },
      { $match: { n: { $gt: 1 } } },
      { $limit: 1 },
    ])
    .toArray();
  if (dupes.length > 0) return 'skipped (duplicates)';

  if (indexes.some((i) => i.name === LEGACY_LINK_INDEX_NAME)) {
    await expenses.dropIndex(LEGACY_LINK_INDEX_NAME);
  }
  await expenses.createIndex(DEBT_LINK_INDEX_KEY, DEBT_LINK_INDEX_OPTIONS);
  return 'created';
}

