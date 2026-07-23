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

const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

const endOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
};

const startOfWeek = (d: Date) => {
  const x = startOfDay(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  return x;
};

const startOfMonth = (d: Date) => {
  const x = startOfDay(d);
  x.setDate(1);
  return x;
};

const endOfMonth = (d: Date) => {
  const x = startOfMonth(d);
  x.setMonth(x.getMonth() + 1);
  x.setDate(0);
  x.setHours(23, 59, 59, 999);
  return x;
};

export function presetToRange(preset: DateRangePreset, custom?: { from: string; to: string }, ref = new Date()): DateRange | null {
  const today = startOfDay(ref);

  switch (preset) {
    case 'this-week':
      return { from: startOfWeek(today), to: endOfDay(ref) };
    case 'last-week': {
      const lw = new Date(today);
      lw.setDate(lw.getDate() - 7);
      const start = startOfWeek(lw);
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      return { from: start, to: end };
    }
    case 'this-month':
      return { from: startOfMonth(today), to: endOfMonth(ref) };
    case 'last-month': {
      const lm = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      return { from: startOfMonth(lm), to: endOfMonth(lm) };
    }
    case 'last-3-months': {
      const from = new Date(today.getFullYear(), today.getMonth() - 2, 1);
      return { from: startOfMonth(from), to: endOfMonth(ref) };
    }
    case 'last-6-months': {
      const from = new Date(today.getFullYear(), today.getMonth() - 5, 1);
      return { from: startOfMonth(from), to: endOfMonth(ref) };
    }
    case 'last-12-months': {
      const from = new Date(today.getFullYear(), today.getMonth() - 11, 1);
      return { from: startOfMonth(from), to: endOfMonth(ref) };
    }
    case 'year-to-date':
      return { from: new Date(today.getFullYear(), 0, 1), to: endOfMonth(ref) };
    case 'all-time':
      return null;
    case 'custom': {
      if (!custom?.from || !custom?.to) return null;
      const f = new Date(custom.from + 'T00:00:00');
      const t = new Date(custom.to + 'T23:59:59');
      if (isNaN(f.getTime()) || isNaN(t.getTime())) return null;
      return { from: f, to: t };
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
    d.toLocaleDateString('en-US', { timeZone: 'America/Bogota', month: 'short', day: 'numeric' });
  return `${fmt(range.from)} → ${fmt(range.to)}`;
}
