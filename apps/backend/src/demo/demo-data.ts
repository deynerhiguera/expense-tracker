import type { DemoConfig, DemoDebtConfig } from './demo-config';
import { localNoon } from '../common/dates';

// Fake financial data for demo mode. Everything is generated relative to
// "today" so the demo always shows the last 6 months, and amounts use a
// fixed-seed PRNG so every restart produces the same numbers.

export interface DemoExpense {
  description: string;
  amount: number;
  category: string;
  date: Date;
  paid: boolean;
  yearly?: boolean;
}

export interface DemoIncome {
  source: string;
  amount: number;
  date: Date;
}

export interface DemoInstallment {
  period: string;
  amount: number;
  paid: boolean;
}

export interface DemoDebt {
  name: string;
  paymentDay: number;
  installments: DemoInstallment[];
}

export const DEMO_CATEGORIES = [
  { name: 'Housing', icon: '🏠', color: '#f59e0b' },
  { name: 'Food', icon: '🍔', color: '#14b8a6' },
  { name: 'Motorcycle', icon: '🏍️', color: '#8b5cf6' },
  { name: 'Work', icon: '💼', color: '#3b82f6' },
  { name: 'Personal growth', icon: '🌱', color: '#10b981' },
  { name: 'Entertainment', icon: '🎬', color: '#ec4899' },
  { name: 'Debts', icon: '💳', color: '#ef4444' },
];

const MONTHS = 6;

const pad = (n: number) => String(n).padStart(2, '0');

const ym = (year: number, month0: number): string => {
  const d = new Date(year, month0, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

const addMonths = (period: string, i: number): string => {
  const [y, m] = period.split('-').map(Number);
  return ym(y, m - 1 + i);
};

const lastDayOf = (year: number, month0: number) =>
  new Date(year, month0 + 1, 0).getDate();

// Noon in Bogotá, so the date never shifts when the UI formats it.
const bogotaNoon = (year: number, month0: number, day: number): Date =>
  localNoon(
    `${year}-${pad(month0 + 1)}-${pad(Math.min(day, lastDayOf(year, month0)))}`,
  );

// Same rule the debts page uses to decide whether an installment is overdue.
const dueDate = (period: string, paymentDay: number): Date => {
  const [y, m] = period.split('-').map(Number);
  return new Date(y, m - 1, Math.min(paymentDay, lastDayOf(y, m - 1)));
};

// Deterministic PRNG (mulberry32).
const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ── Expenses ──
//
// Story for the video: June–August overspending, September break-even,
// October–November saving. Each month's total is pinned to
//   income × (1 − SAVINGS_RATE[month])
// and the flexible "Restaurants & delivery" line absorbs the difference,
// so it visibly shrinks as the habit kicks in. Paid loan installments are
// recorded as "Debts" expenses (as in the real app), so every page agrees.

// Oldest → current month.
const SAVINGS_RATE = [-0.08, -0.06, -0.03, 0.005, 0.06, 0.09];
const FLEX = { description: 'Restaurants & delivery', category: 'Food', day: 19 };
const FLEX_MIN = 30_000;

interface Template {
  description: string;
  category: string;
  day: number;
  base: number;
  jitter?: number; // ± fraction of base
  // Which months (0 = oldest of the 6, 5 = current) include it. Default: all.
  months?: number[];
}

const TEMPLATES: Template[] = [
  // Housing
  { description: 'Rent', category: 'Housing', day: 5, base: 550_000 },
  { description: 'Utilities', category: 'Housing', day: 12, base: 110_000, jitter: 0.1 },
  { description: 'Internet', category: 'Housing', day: 27, base: 70_000 },
  { description: 'Mobile plan', category: 'Housing', day: 28, base: 40_000 },
  { description: 'Cleaning supplies', category: 'Housing', day: 7, base: 35_000, jitter: 0.2 },
  // Food
  { description: 'Groceries', category: 'Food', day: 3, base: 210_000, jitter: 0.08 },
  { description: 'Groceries', category: 'Food', day: 18, base: 180_000, jitter: 0.1 },
  { description: 'Coffee & snacks', category: 'Food', day: 23, base: 35_000, jitter: 0.3 },
  // Motorcycle
  { description: 'Gasoline', category: 'Motorcycle', day: 8, base: 55_000, jitter: 0.1 },
  { description: 'Gasoline', category: 'Motorcycle', day: 22, base: 55_000, jitter: 0.1 },
  { description: 'Oil change', category: 'Motorcycle', day: 15, base: 65_000, months: [0, 3] },
  { description: 'Brake pads', category: 'Motorcycle', day: 17, base: 90_000, months: [4] },
  // Work
  { description: 'Claude Pro', category: 'Work', day: 2, base: 85_000 },
  { description: 'Cloud hosting', category: 'Work', day: 9, base: 20_000, jitter: 0.2 },
  { description: 'Coworking day pass', category: 'Work', day: 16, base: 30_000, months: [1, 3, 5] },
  { description: 'Domain renewal', category: 'Work', day: 20, base: 62_000, months: [1] },
  // Personal growth
  { description: 'Gym', category: 'Personal growth', day: 1, base: 90_000 },
  { description: 'Online course', category: 'Personal growth', day: 14, base: 99_000, months: [0, 2] },
  { description: 'Books', category: 'Personal growth', day: 21, base: 45_000, months: [1, 3] },
  // Entertainment — Netflix gets cancelled in September.
  { description: 'Spotify', category: 'Entertainment', day: 14, base: 17_000 },
  { description: 'Netflix', category: 'Entertainment', day: 16, base: 45_000, months: [0, 1, 2] },
  { description: 'Cinema', category: 'Entertainment', day: 25, base: 40_000, jitter: 0.2, months: [0, 2, 3, 5] },
];

// A few past items left unpaid on purpose: `${monthIndex}:${description}`.
const UNPAID_PAST = new Set(['4:Utilities', '3:Books']);

// Yearly bills, due after the 6-month window: [months ahead, day].
const YEARLY_BILLS = [
  { description: 'SOAT', category: 'Motorcycle', amount: 343_000, monthsAhead: 1, day: 9 },
  { description: 'Tecnomecánica', category: 'Motorcycle', amount: 228_000, monthsAhead: 3, day: 14 },
];

// Round to the nearest 100 pesos (or 1,000 for larger amounts).
const roundCop = (n: number) =>
  n >= 100_000 ? Math.round(n / 1000) * 1000 : Math.round(n / 100) * 100;

export function buildExpenses(
  config: DemoConfig,
  debts: DemoDebt[],
  today: Date,
): DemoExpense[] {
  const random = rng(20260601);
  const income = config.salary.monthlyAmount;
  const out: DemoExpense[] = [];

  for (let idx = 0; idx < MONTHS; idx++) {
    const first = new Date(
      today.getFullYear(),
      today.getMonth() - (MONTHS - 1 - idx),
      1,
    );
    const y = first.getFullYear();
    const m0 = first.getMonth();
    const period = ym(y, m0);
    const month: DemoExpense[] = [];
    const add = (e: Omit<DemoExpense, 'paid'>, unpaid = false) => {
      const upcoming = e.date.getTime() > today.getTime();
      month.push({ ...e, paid: !upcoming && !unpaid });
    };

    for (const t of TEMPLATES) {
      if (t.months && !t.months.includes(idx)) continue;
      const jitter = t.jitter ? (random() * 2 - 1) * t.jitter : 0;
      add(
        {
          description: t.description,
          amount: roundCop(t.base * (1 + jitter)),
          category: t.category,
          date: bogotaNoon(y, m0, t.day),
        },
        UNPAID_PAST.has(`${idx}:${t.description}`),
      );
    }

    // Loan installments paid this month.
    for (const d of debts) {
      const inst = d.installments.find((i) => i.period === period);
      if (!inst?.paid) continue;
      month.push({
        description: `${d.name} · installment`,
        amount: inst.amount,
        category: 'Debts',
        date: bogotaNoon(y, m0, d.paymentDay),
        paid: true,
      });
    }

    const target = Math.round(income * (1 - SAVINGS_RATE[idx]));
    const fixed = month.reduce((s, e) => s + e.amount, 0);
    let flex = target - fixed;
    if (flex < FLEX_MIN) {
      console.warn(
        `[demo] ${period}: fixed expenses ${fixed} exceed the story target ${target}; ` +
          'raise salary.monthlyAmount or lower the debt amounts in demo.config.local.json',
      );
      flex = FLEX_MIN;
    }
    add({ ...FLEX, amount: flex, date: bogotaNoon(y, m0, FLEX.day) });
    out.push(...month);
  }

  for (const b of YEARLY_BILLS) {
    const due = new Date(today.getFullYear(), today.getMonth() + b.monthsAhead, 1);
    out.push({
      description: b.description,
      amount: b.amount,
      category: b.category,
      date: bogotaNoon(due.getFullYear(), due.getMonth(), b.day),
      paid: false,
      yearly: true,
    });
  }

  return out.sort((a, b) => b.date.getTime() - a.date.getTime());
}

// ── Income ──

export function buildIncome(config: DemoConfig, today: Date): DemoIncome[] {
  const out: DemoIncome[] = [];
  for (let offset = MONTHS - 1; offset >= 0; offset--) {
    const first = new Date(today.getFullYear(), today.getMonth() - offset, 1);
    const date = bogotaNoon(
      first.getFullYear(),
      first.getMonth(),
      config.salary.payDay || 1,
    );
    if (date.getTime() > today.getTime()) continue; // not paid yet
    out.push({
      source: config.salary.source || 'Salary',
      amount: config.salary.monthlyAmount,
      date,
    });
  }
  return out;
}

// ── Debts ──

// Build the schedule so the debts page shows the requested status *today*:
// `firstOpen` is the first installment whose due date hasn't passed yet.
export function buildDebt(d: DemoDebtConfig, today: Date): DemoDebt {
  const startOfToday = new Date(today);
  startOfToday.setHours(0, 0, 0, 0);
  const current = ym(today.getFullYear(), today.getMonth());
  const firstOpen =
    dueDate(current, d.paymentDay) < startOfToday
      ? addMonths(current, 1)
      : current;

  const total = Math.round(d.totalMonths);
  let elapsed: number; // installments whose due date has passed
  let unpaidPastDue = 0;
  if (d.status === 'almost-paid-off') {
    const remaining = Math.max(1, Math.min(total - 1, d.remaining ?? 2));
    elapsed = total - remaining;
  } else if (d.status === 'behind') {
    unpaidPastDue = Math.max(1, d.behindBy ?? 3);
    const paid = d.paidMonths ?? Math.floor(total / 3);
    elapsed = Math.min(total, paid + unpaidPastDue);
  } else {
    elapsed = Math.min(total - 1, d.paidMonths ?? Math.floor(total / 3));
  }

  const start = addMonths(firstOpen, -elapsed);
  const installments = Array.from({ length: total }, (_, i) => ({
    period: addMonths(start, i),
    amount: d.monthlyAmount,
    paid: i < elapsed - unpaidPastDue,
  }));
  return { name: d.name, paymentDay: d.paymentDay, installments };
}
