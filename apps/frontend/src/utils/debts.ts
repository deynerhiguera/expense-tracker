import type { Debt, Installment } from '../services/debtsService';
import { APP_TIME_ZONE, dayInMonth, localNoon } from './dates';

// Dates in the app are shown in English (en-US), Bogotá calendar days.
const DUE_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: APP_TIME_ZONE,
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

/** Due day of an installment ("YYYY-MM-DD"): its month + the debt's own payment day. */
export const installmentDueKey = (period: string, paymentDay: number): string =>
  dayInMonth(period, paymentDay);

/** "Dec 14, 2025": the installment's due date with the debt's own payment day. */
export const installmentDueLabel = (period: string, paymentDay: number): string =>
  DUE_FORMAT.format(localNoon(installmentDueKey(period, paymentDay)));

/** "Dec 3, 2026" for any stored instant. */
export const formatDayLabel = (date: string | Date): string =>
  DUE_FORMAT.format(new Date(date));

export type DebtStatus = 'active' | 'paid-off' | 'archived';

export const debtId = (d: Debt): string => (d.id ?? d._id ?? '') as string;

export const isPaidOff = (d: Debt): boolean =>
  d.installments.length > 0 && d.installments.every((i) => i.paid);

export const debtStatus = (d: Debt): DebtStatus =>
  d.archivedAt ? 'archived' : isPaidOff(d) ? 'paid-off' : 'active';

const paidAmount = (inst: Installment[]) =>
  inst.reduce((s, i) => s + (i.paid ? i.amount : 0), 0);

/** Unpaid installments whose due day is before `todayKey`. */
export const overdueInstallments = (d: Debt, todayKey: string): Installment[] =>
  d.installments.filter(
    (i) => !i.paid && installmentDueKey(i.period, d.paymentDay) < todayKey,
  );

/**
 * Splits the Debts page: active debts on top, paid-off and archived ones in
 * the collapsible "Paid off" section (paid-off first, then archived).
 */
export function splitDebts(debts: Debt[]): { active: Debt[]; closed: Debt[] } {
  const active = debts.filter((d) => debtStatus(d) === 'active');
  const closed = [
    ...debts.filter((d) => debtStatus(d) === 'paid-off'),
    ...debts.filter((d) => debtStatus(d) === 'archived'),
  ];
  return { active, closed };
}

export interface DebtTotals {
  totalRemaining: number; // active debts only
  totalPaid: number; // active + paid-off (archived debts were deleted)
  behind: number; // active debts with an overdue installment
  nextPayment: number; // next unpaid installment of each active debt
}

export function debtTotals(debts: Debt[], todayKey: string): DebtTotals {
  const totals: DebtTotals = { totalRemaining: 0, totalPaid: 0, behind: 0, nextPayment: 0 };
  for (const d of debts) {
    const status = debtStatus(d);
    if (status === 'archived') continue;
    totals.totalPaid += paidAmount(d.installments);
    if (status === 'paid-off') continue;
    totals.totalRemaining += d.installments.reduce(
      (s, i) => s + (i.paid ? 0 : i.amount),
      0,
    );
    if (overdueInstallments(d, todayKey).length > 0) totals.behind++;
    const next = d.installments.find(
      (i) => !i.paid && installmentDueKey(i.period, d.paymentDay) >= todayKey,
    );
    totals.nextPayment += next?.amount ?? 0;
  }
  return totals;
}

export interface ClosedDebtSummary {
  id: string;
  name: string;
  status: Exclude<DebtStatus, 'active'>;
  totalPaid: number;
  installments: number;
  paidInstallments: number;
  lastPayment: string | null; // "Dec 3, 2026"
}

export const closedDebtSummary = (d: Debt): ClosedDebtSummary => ({
  id: debtId(d),
  name: d.name,
  status: debtStatus(d) === 'archived' ? 'archived' : 'paid-off',
  totalPaid: paidAmount(d.installments),
  installments: d.installments.length,
  paidInstallments: d.installments.filter((i) => i.paid).length,
  lastPayment: d.lastPaymentDate ? formatDayLabel(d.lastPaymentDate) : null,
});
