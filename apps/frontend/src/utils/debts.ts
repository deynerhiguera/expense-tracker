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
