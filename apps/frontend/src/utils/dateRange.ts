import {
  APP_TIME_ZONE,
  addDays,
  addMonths,
  endOfLocalDay,
  firstDayOfMonth,
  isDayKey,
  isoWeekday,
  lastDayOfMonth,
  startOfLocalDay,
  todayKey,
} from './dates';

export type DateRangePreset =
  | 'this-week'
  | 'last-week'
  | 'this-month'
  | 'last-month'
  | 'last-3-months'
  | 'last-6-months'
  | 'last-12-months'
  | 'year-to-date'
  | 'all-time'
  | 'custom';

export interface DateRange {
  from: Date;
  to: Date;
}

export interface DateRangeValue {
  preset: DateRangePreset;
  custom: { from: string; to: string };
}

export const PRESETS: { id: DateRangePreset; label: string }[] = [
  { id: 'this-week', label: 'This week' },
  { id: 'last-week', label: 'Last week' },
  { id: 'this-month', label: 'This month' },
  { id: 'last-month', label: 'Last month' },
  { id: 'last-3-months', label: 'Last 3 months' },
  { id: 'last-6-months', label: 'Last 6 months' },
  { id: 'last-12-months', label: 'Last 12 months' },
  { id: 'year-to-date', label: 'YTD' },
  { id: 'all-time', label: 'All time' },
  { id: 'custom', label: 'Custom' },
];

// A range covers whole Bogotá calendar days: 00:00 on the first day through
// 23:59:59.999 on the last, whatever time zone the machine is in.
const days = (fromKey: string, toKey: string): DateRange => ({
  from: startOfLocalDay(fromKey),
  to: endOfLocalDay(toKey),
});

const monthsBack = (month: string, n: number) => firstDayOfMonth(addMonths(month, -n));

export function presetToRange(preset: DateRangePreset, custom?: { from: string; to: string }, ref = new Date()): DateRange | null {
  const today = todayKey(ref);
  const month = today.slice(0, 7);
  const monday = addDays(today, 1 - isoWeekday(today));

  switch (preset) {
    case 'this-week':
      return days(monday, today);
    case 'last-week':
      return days(addDays(monday, -7), addDays(monday, -1));
    case 'this-month':
      return days(firstDayOfMonth(month), lastDayOfMonth(month));
    case 'last-month': {
      const last = addMonths(month, -1);
      return days(firstDayOfMonth(last), lastDayOfMonth(last));
    }
    case 'last-3-months':
      return days(monthsBack(month, 2), lastDayOfMonth(month));
    case 'last-6-months':
      return days(monthsBack(month, 5), lastDayOfMonth(month));
    case 'last-12-months':
      return days(monthsBack(month, 11), lastDayOfMonth(month));
    case 'year-to-date':
      return days(`${month.slice(0, 4)}-01-01`, lastDayOfMonth(month));
    case 'all-time':
      return null;
    case 'custom': {
      if (!isDayKey(custom?.from) || !isDayKey(custom?.to)) return null;
      try {
        return days(custom.from, custom.to);
      } catch {
        return null; // impossible day (e.g. Feb 30)
      }
    }
  }
}

export function rangeContains(range: DateRange | null, date: Date | string): boolean {
  if (!range) return true;
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return false;
  return d >= range.from && d <= range.to;
}

export function describeRange(range: DateRange | null, preset: DateRangePreset): string {
  if (!range) return preset === 'all-time' ? 'All time' : 'Select a range';
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-US', { timeZone: APP_TIME_ZONE, month: 'short', day: 'numeric' });
  return `${fmt(range.from)} → ${fmt(range.to)}`;
}
