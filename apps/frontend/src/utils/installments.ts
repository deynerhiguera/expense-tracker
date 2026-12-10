import type { Debt, Installment } from '../services/debtsService';
import type { DateRange } from './dateRange';
import {
  dayInMonth,
  firstDayOfMonth,
  lastDayOfMonth,
  localDateKey,
  localMonthKey,
  localNoon,
  todayKey,
} from './dates';

// Due day of an installment ("YYYY-MM-DD", Bogotá): its month plus the debt's
// payment day, clamped to the month's last day (day 31 in a 30-day month).
export const installmentDueKey = (period: string, paymentDay: number): string =>
  dayInMonth(period, paymentDay);

export interface OpenInstallment {
  debtId: string;
  debtName: string;
  installment: Installment;
  dueKey: string; // "YYYY-MM-DD"
  due: Date; // dueKey at Bogotá noon, for display
  behind: boolean; // its due day has passed and it is still unpaid
}

export interface OpenInstallments {
  due: OpenInstallment[]; // unpaid, due inside the selected period
  behind: OpenInstallment[]; // unpaid, from months before it you skipped
  dueTotal: number;
  behindTotal: number;
}

// Unpaid installments that weigh on the selected period.
//
// - `due`: unpaid installments whose due day falls inside the range.
// - `behind`: unpaid installments due before the range. They count while the
//   range reaches today: a skipped month is still owed, so it keeps lowering
//   the money left until you pay it. A range entirely in the past shows what
//   was due then, without later debt.
//
// All time (null range) means everything owed up to the end of this month;
// months before this one are reported as behind.
export function openInstallments(
  debts: Debt[],
  range: DateRange | null,
  now = new Date(),
): OpenInstallments {
  const today = todayKey(now);
  const thisMonth = localMonthKey(now);
  const fromKey = range ? localDateKey(range.from) : firstDayOfMonth(thisMonth);
  const toKey = range ? localDateKey(range.to) : lastDayOfMonth(thisMonth);
  const reachesToday = toKey >= today;

  const due: OpenInstallment[] = [];
  const behind: OpenInstallment[] = [];

  for (const debt of debts) {
    if (debt.archivedAt) continue;
    const debtId = (debt.id ?? debt._id) as string;
    for (const installment of debt.installments) {
      if (installment.paid) continue;
      const dueKey = installmentDueKey(installment.period, debt.paymentDay);
      const item = {
        debtId,
        debtName: debt.name,
        installment,
        dueKey,
        due: localNoon(dueKey),
        behind: dueKey < today,
      };
      if (dueKey >= fromKey && dueKey <= toKey) due.push(item);
      else if (dueKey < fromKey && reachesToday) behind.push(item);
    }
  }

  const byDue = (a: OpenInstallment, b: OpenInstallment) =>
    a.dueKey.localeCompare(b.dueKey);
  due.sort(byDue);
  behind.sort(byDue);

  const sum = (xs: OpenInstallment[]) =>
    xs.reduce((s, x) => s + x.installment.amount, 0);
  return { due, behind, dueTotal: sum(due), behindTotal: sum(behind) };
}
