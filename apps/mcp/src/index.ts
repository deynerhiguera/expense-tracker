#!/usr/bin/env node
// MCP server for the expense tracker. Talks to the NestJS backend over REST,
// so the backend (or the desktop app, which starts it) must be running.
//
// Config (env):
//   EXPENSE_TRACKER_API_URL   default http://localhost:47821
//   EXPENSE_TRACKER_EMAIL     falls back to ADMIN_EMAIL in apps/backend/.env
//   EXPENSE_TRACKER_PASSWORD  falls back to ADMIN_PASSWORD in apps/backend/.env
//
// stdout is the MCP channel: log only to stderr.

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const here = dirname(fileURLToPath(import.meta.url));

function readBackendEnv(): Record<string, string> {
  try {
    const raw = readFileSync(resolve(here, '../../backend/.env'), 'utf8');
    const out: Record<string, string> = {};
    for (const line of raw.split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
    return out;
  } catch {
    return {};
  }
}

const backendEnv = readBackendEnv();
const API_URL = (
  process.env.EXPENSE_TRACKER_API_URL ??
  `http://localhost:${backendEnv.PORT ?? 47821}`
).replace(/\/$/, '');
const EMAIL = process.env.EXPENSE_TRACKER_EMAIL ?? backendEnv.ADMIN_EMAIL;
const PASSWORD = process.env.EXPENSE_TRACKER_PASSWORD ?? backendEnv.ADMIN_PASSWORD;

// ---------- API client ----------

let token: string | null = null;

async function login(): Promise<string> {
  if (!EMAIL || !PASSWORD) {
    throw new Error(
      'No credentials: set EXPENSE_TRACKER_EMAIL and EXPENSE_TRACKER_PASSWORD',
    );
  }
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  if (!res.ok) throw new Error(`Login failed (${res.status}): ${await res.text()}`);
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

async function api<T = unknown>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string | number | undefined>,
): Promise<T> {
  const url = new URL(API_URL + path);
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
  }

  const send = async () => {
    token ??= await login();
    return fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  };

  let res: Response;
  try {
    res = await send();
    if (res.status === 401) {
      token = null; // expired JWT: log in again once
      res = await send();
    }
  } catch (err) {
    throw new Error(
      `Cannot reach the expense tracker at ${API_URL}. Is the backend or the desktop app running? (${(err as Error).message})`,
    );
  }

  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} failed (${res.status}): ${text}`);
  return (text ? JSON.parse(text) : null) as T;
}

// ---------- helpers ----------

const ok = (data: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
});

const fail = (err: unknown) => ({
  isError: true,
  content: [{ type: 'text' as const, text: (err as Error).message ?? String(err) }],
});

// Wrap a tool handler so API errors come back to Claude as tool errors.
function safe<A>(fn: (args: A) => Promise<unknown>) {
  return async (args: A) => {
    try {
      return ok(await fn(args));
    } catch (err) {
      return fail(err);
    }
  };
}

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}/, 'Use YYYY-MM-DD')
  .describe('Date as YYYY-MM-DD');
const period = z
  .string()
  .regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM')
  .describe('Month as YYYY-MM');
const id = z.string().min(1).describe('Record id (_id)');

type Dated = { date: string; category?: string; description?: string; source?: string };

// Dates are stored as UTC midnight of the chosen day (same as the web app
// sends them), so filter on the calendar-day part.
function inRange<T extends Dated>(rows: T[], from?: string, to?: string): T[] {
  return rows.filter((r) => {
    const day = String(r.date).slice(0, 10);
    return (!from || day >= from.slice(0, 10)) && (!to || day <= to.slice(0, 10));
  });
}

// Local calendar date, not UTC (in Colombia UTC is already tomorrow after 7pm).
function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const newestFirst = <T extends Dated>(rows: T[]) =>
  [...rows].sort((a, b) => +new Date(b.date) - +new Date(a.date));

// ---------- server ----------

const server = new McpServer({ name: 'expense-tracker', version: '1.0.0' });

// Analytics
server.registerTool(
  'get_summary',
  {
    title: 'Financial summary',
    description:
      'Totals of income, expenses and balance for a date range. With no dates, covers all time.',
    inputSchema: { from: isoDate.optional(), to: isoDate.optional() },
  },
  safe(({ from, to }) => api('GET', '/analytics/summary', undefined, { from, to })),
);

server.registerTool(
  'get_expenses_by_category',
  {
    title: 'Expenses by category',
    description: 'Expense totals grouped by category for a date range.',
    inputSchema: { from: isoDate.optional(), to: isoDate.optional() },
  },
  safe(({ from, to }) => api('GET', '/analytics/by-category', undefined, { from, to })),
);

server.registerTool(
  'get_monthly_trend',
  {
    title: 'Monthly trend',
    description: 'Income and expenses per month for the last N months.',
    inputSchema: { months: z.number().int().min(1).max(36).default(6) },
  },
  safe(({ months }) => api('GET', '/analytics/trend', undefined, { months })),
);

server.registerTool(
  'get_top_expenses',
  {
    title: 'Top expenses',
    description: 'The largest expenses.',
    inputSchema: { limit: z.number().int().min(1).max(100).default(10) },
  },
  safe(({ limit }) => api('GET', '/analytics/top-expenses', undefined, { limit })),
);

// Expenses
server.registerTool(
  'list_expenses',
  {
    title: 'List expenses',
    description:
      'List expenses, newest first, optionally filtered by date range, category or text in the description.',
    inputSchema: {
      from: isoDate.optional(),
      to: isoDate.optional(),
      category: z.string().optional().describe('Exact category name'),
      search: z.string().optional().describe('Text contained in the description'),
      limit: z.number().int().min(1).max(500).default(50),
    },
    annotations: { readOnlyHint: true },
  },
  safe(async ({ from, to, category, search, limit }) => {
    let rows = inRange(await api<Dated[]>('GET', '/expenses'), from, to);
    if (category) rows = rows.filter((r) => r.category?.toLowerCase() === category.toLowerCase());
    if (search) {
      const s = search.toLowerCase();
      rows = rows.filter((r) => r.description?.toLowerCase().includes(s));
    }
    const sorted = newestFirst(rows);
    return { total: sorted.length, shown: Math.min(limit, sorted.length), expenses: sorted.slice(0, limit) };
  }),
);

server.registerTool(
  'add_expense',
  {
    title: 'Add expense',
    description:
      'Record a new expense. Use list_categories first to pick an existing category name.',
    inputSchema: {
      description: z.string().min(1),
      amount: z.number().positive().describe('Amount in COP'),
      category: z.string().min(1).describe('Category name'),
      date: isoDate.optional().describe('Defaults to today'),
      paid: z.boolean().optional(),
      yearly: z.boolean().optional().describe('Yearly bill (e.g. SOAT); date is when it is due'),
    },
  },
  safe(({ date, ...rest }) =>
    api('POST', '/expenses', { ...rest, date: date ?? today() }),
  ),
);

server.registerTool(
  'update_expense',
  {
    title: 'Update expense',
    description: 'Change fields of an existing expense.',
    inputSchema: {
      id,
      description: z.string().min(1).optional(),
      amount: z.number().positive().optional(),
      category: z.string().min(1).optional(),
      date: isoDate.optional(),
      paid: z.boolean().optional(),
      yearly: z.boolean().optional(),
    },
    annotations: { idempotentHint: true },
  },
  safe(({ id, ...fields }) => api('PATCH', `/expenses/${id}`, fields)),
);

server.registerTool(
  'delete_expense',
  {
    title: 'Delete expense',
    description:
      'Delete an expense.',
    inputSchema: { id },
    annotations: { destructiveHint: true },
  },
  safe(({ id }) => api('DELETE', `/expenses/${id}`)),
);

// Income
server.registerTool(
  'list_income',
  {
    title: 'List income',
    description: 'List income entries, newest first, optionally within a date range.',
    inputSchema: {
      from: isoDate.optional(),
      to: isoDate.optional(),
      limit: z.number().int().min(1).max(500).default(50),
    },
    annotations: { readOnlyHint: true },
  },
  safe(async ({ from, to, limit }) => {
    const rows = newestFirst(inRange(await api<Dated[]>('GET', '/income'), from, to));
    return { total: rows.length, shown: Math.min(limit, rows.length), income: rows.slice(0, limit) };
  }),
);

server.registerTool(
  'add_income',
  {
    title: 'Add income',
    description: 'Record a new income entry.',
    inputSchema: {
      source: z.string().min(1).describe('Where the money came from, e.g. Salary'),
      amount: z.number().positive().describe('Amount in COP'),
      date: isoDate.optional().describe('Defaults to today'),
    },
  },
  safe(({ date, ...rest }) =>
    api('POST', '/income', { ...rest, date: date ?? today() }),
  ),
);

server.registerTool(
  'delete_income',
  {
    title: 'Delete income',
    description: 'Delete an income entry.',
    inputSchema: { id },
    annotations: { destructiveHint: true },
  },
  safe(({ id }) => api('DELETE', `/income/${id}`)),
);

// Categories
server.registerTool(
  'list_categories',
  {
    title: 'List categories',
    description: 'List expense categories.',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  },
  safe(() => api('GET', '/categories')),
);

server.registerTool(
  'add_category',
  {
    title: 'Add category',
    description: 'Create an expense category.',
    inputSchema: {
      name: z.string().min(1),
      icon: z.string().optional(),
      color: z.string().optional().describe('Hex color, e.g. #22c55e'),
    },
  },
  safe((args) => api('POST', '/categories', args)),
);

// Debts
server.registerTool(
  'list_debts',
  {
    title: 'List debts',
    description:
      'List debts with their installment schedule (period YYYY-MM, amount, paid) and remaining balance.',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  },
  safe(async () => {
    type Debt = { name: string; installments: { amount: number; paid: boolean }[] };
    const debts = await api<Debt[]>('GET', '/debts');
    return debts.map((d) => ({
      ...d,
      remaining: d.installments.filter((i) => !i.paid).reduce((s, i) => s + i.amount, 0),
      installmentsLeft: d.installments.filter((i) => !i.paid).length,
    }));
  }),
);

server.registerTool(
  'add_debt',
  {
    title: 'Add debt',
    description: 'Create a debt paid in equal monthly installments.',
    inputSchema: {
      name: z.string().min(1),
      paymentDay: z.number().int().min(1).max(31).describe('Day of month the installment is due'),
      monthlyAmount: z.number().min(0).describe('Installment amount in COP'),
      totalMonths: z.number().int().min(1),
      startMonth: period.describe('First installment month, YYYY-MM'),
    },
  },
  safe((args) => api('POST', '/debts', args)),
);

server.registerTool(
  'set_installment_paid',
  {
    title: 'Mark debt installment paid',
    description: 'Mark one installment of a debt as paid or unpaid.',
    inputSchema: {
      id: id.describe('Debt id'),
      period: period.describe('Installment month, YYYY-MM'),
      paid: z.boolean().default(true),
    },
    annotations: { idempotentHint: true },
  },
  safe(async ({ id, period, paid }) => {
    type Installment = { period: string; amount: number; paid: boolean };
    const debts = await api<{ _id: string; installments: Installment[] }[]>('GET', '/debts');
    const debt = debts.find((d) => d._id === id);
    if (!debt) throw new Error(`Debt ${id} not found`);
    if (!debt.installments.some((i) => i.period === period)) {
      throw new Error(`Debt ${id} has no installment for ${period}`);
    }
    // The API replaces the whole schedule, same as the web app does.
    const installments = debt.installments.map(({ period: p, amount, paid: wasPaid }) => ({
      period: p,
      amount,
      paid: p === period ? paid : wasPaid,
    }));
    return api('PATCH', `/debts/${id}`, { installments });
  }),
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error(`expense-tracker MCP server ready (API: ${API_URL})`);
