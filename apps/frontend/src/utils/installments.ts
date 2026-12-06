import type { Debt, Installment } from '../services/debtsService';
import type { DateRange } from './dateRange';

// Due date of an installment: its month + the debt's payment day, clamped to
// the last day of the month (e.g. day 31 in a 30-day month).
export const installmentDueDate = (period: string, paymentDay: number): Date => {
  const [y, m] = period.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return new Date(y, m - 1, Math.min(paymentDay, lastDay));
};

export interface OpenInstallment {
  debtId: string;
  debtName: string;
  installment: Installment;
  due: Date;
  behind: boolean; // due before the selected period and still unpaid
}

export interface OpenInstallments {
  due: OpenInstallment[]; // unpaid, due inside the selected period
  behind: OpenInstallment[]; // unpaid, from earlier months you skipped
  dueTotal: number;
  behindTotal: number;
}

// Unpaid installments that weigh on the selected period.
//
// - `due`: unpaid installments whose due date falls inside the range.
// - `behind`: unpaid installments from before the range. They only count
//   while the range reaches the present: a skipped month is still owed
//   today, so it keeps reducing the real number until you pay it.
//
// All-time (null range) means "everything owed up to the end of this month",
// with earlier months reported as behind.
export function openInstallments(
  debts: Debt[],
  range: DateRange | null,
  now = new Date(),
): OpenInstallments {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const from = range?.from ?? new Date(now.getFullYear(), now.getMonth(), 1);
  const to =
    range?.to ??
    new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  const reachesPresent = to >= startOfToday;

  const due: OpenInstallment[] = [];
  const behind: OpenInstallment[] = [];

  for (const debt of debts) {
    const debtId = (debt.id ?? debt._id) as string;
    for (const installment of debt.installments) {
      if (installment.paid) continue;
      const date = installmentDueDate(installment.period, debt.paymentDay);
      const item = { debtId, debtName: debt.name, installment, due: date };
      if (date >= from && date <= to) {
        due.push({ ...item, behind: date < startOfToday });
      } else if (date < from && reachesPresent) {
        behind.push({ ...item, behind: true });
      }
    }
  }

  const byDate = (a: OpenInstallment, b: OpenInstallment) =>
    a.due.getTime() - b.due.getTime();
  due.sort(byDate);
  behind.sort(byDate);

  const sum = (xs: OpenInstallment[]) =>
    xs.reduce((s, x) => s + x.installment.amount, 0);
  return { due, behind, dueTotal: sum(due), behindTotal: sum(behind) };
}
