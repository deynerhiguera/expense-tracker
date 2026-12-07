import { readFileSync } from 'fs';

// Shape of demo.config.local.json (see demo.config.example.json at the repo
// root). Only the financial values feed the fake data; profile + currency are
// forwarded to the frontend by scripts/demo.mjs.

export type DemoDebtStatus = 'up-to-date' | 'behind' | 'almost-paid-off';

export interface DemoDebtConfig {
  name: string;
  monthlyAmount: number;
  totalMonths: number;
  paymentDay: number;
  status: DemoDebtStatus;
  // up-to-date / behind: installments already paid (defaults to ~1/3).
  paidMonths?: number;
  // behind: how many past-due installments are unpaid (default 3).
  behindBy?: number;
  // almost-paid-off: installments still pending (default 2).
  remaining?: number;
}

export interface DemoConfig {
  profile: { displayName: string; email: string; github: string };
  login: { password: string };
  currency: { copPerUsd: number };
  ports: { frontend: number; backend: number };
  salary: { source: string; monthlyAmount: number; payDay: number };
  debts: DemoDebtConfig[];
}

const fail = (msg: string): never => {
  throw new Error(`[demo config] ${msg}`);
};

const positive = (v: unknown, path: string): number => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) {
    fail(`${path} must be a positive number`);
  }
  return v as number;
};

export function loadDemoConfig(path: string): DemoConfig {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    return fail(`cannot read ${path}: ${(err as Error).message}`);
  }
  const c = raw as DemoConfig;
  if (!c.profile?.email) fail('profile.email is required');
  if (!c.login?.password) fail('login.password is required');
  positive(c.currency?.copPerUsd, 'currency.copPerUsd');
  positive(c.salary?.monthlyAmount, 'salary.monthlyAmount');
  if (!Array.isArray(c.debts)) fail('debts must be an array');
  c.debts.forEach((d, i) => {
    if (!d.name) fail(`debts[${i}].name is required`);
    positive(d.monthlyAmount, `debts[${i}].monthlyAmount`);
    positive(d.totalMonths, `debts[${i}].totalMonths`);
    positive(d.paymentDay, `debts[${i}].paymentDay`);
    if (!['up-to-date', 'behind', 'almost-paid-off'].includes(d.status)) {
      fail(`debts[${i}].status must be up-to-date | behind | almost-paid-off`);
    }
  });
  return c;
}
