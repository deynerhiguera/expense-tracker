// Calendar dates in this app are always local dates in America/Bogota.
//
// - A "day key" is a local calendar date, "YYYY-MM-DD"; a "month key" is
//   "YYYY-MM". They are what the API accepts and returns for dates.
// - A record dated on a calendar day is stored at noon Bogotá time of that
//   day (localNoon), so it reads as the same day in any time zone and in UTC.
// - Ranges cover whole local days: from 00:00:00.000 of the first day to
//   23:59:59.999 of the last day, Bogotá time.
//
// This file has no imports so it can be shared as-is: the backend compiles
// it, the frontend re-exports it (src/utils/dates.ts) and the MCP server
// imports it directly. Keep it dependency-free.

export const APP_TIME_ZONE = 'America/Bogota';

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

const wallClockFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: APP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const pad = (n: number, width = 2): string => String(n).padStart(width, '0');

interface WallClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function wallClock(instant: Date): WallClock {
  const parts: Record<string, string> = {};
  for (const p of wallClockFormat.formatToParts(instant))
    parts[p.type] = p.value;
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

// APP_TIME_ZONE's UTC offset at `instant`, in ms (−5 h for Bogotá).
function offsetMs(instant: number): number {
  const w = wallClock(new Date(instant));
  const asUtc = Date.UTC(
    w.year,
    w.month - 1,
    w.day,
    w.hour,
    w.minute,
    w.second,
  );
  return asUtc - (instant - (((instant % 1000) + 1000) % 1000));
}

// The instant at which the clock in APP_TIME_ZONE shows this wall time.
function zonedInstant(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  ms = 0,
): Date {
  const naive = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  const firstGuess = naive - offsetMs(naive);
  // Second pass settles a guess that landed across an offset change.
  return new Date(naive - offsetMs(firstGuess));
}

function splitDayKey(key: string): [number, number, number] {
  const m = DAY_RE.exec(key);
  if (!m) throw new RangeError(`Invalid date "${key}": expected YYYY-MM-DD`);
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    throw new RangeError(`Invalid date "${key}": no such calendar day`);
  }
  return [y, mo, d];
}

function splitMonthKey(key: string): [number, number] {
  const m = MONTH_RE.exec(key);
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) {
    throw new RangeError(`Invalid month "${key}": expected YYYY-MM`);
  }
  return [Number(m[1]), Number(m[2])];
}

export const isDayKey = (value: unknown): value is string =>
  typeof value === 'string' && DAY_RE.test(value);

export const isMonthKey = (value: unknown): value is string =>
  typeof value === 'string' && MONTH_RE.test(value);

// ---------- instant → local calendar ----------

/** Local calendar day of an instant (or of a day key, returned validated). */
export function localDateKey(value: Date | string | number): string {
  if (isDayKey(value)) {
    splitDayKey(value);
    return value;
  }
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw new RangeError(`Invalid date "${String(value)}"`);
  }
  const w = wallClock(d);
  return `${pad(w.year, 4)}-${pad(w.month)}-${pad(w.day)}`;
}

/** Local calendar month ("YYYY-MM") of an instant or day key. */
export const localMonthKey = (value: Date | string | number): string =>
  localDateKey(value).slice(0, 7);

/** Today's local calendar day. */
export const todayKey = (now: Date = new Date()): string => localDateKey(now);

// ---------- local calendar → instant ----------

export function startOfLocalDay(dayKey: string): Date {
  const [y, m, d] = splitDayKey(dayKey);
  return zonedInstant(y, m, d);
}

export function endOfLocalDay(dayKey: string): Date {
  return new Date(startOfLocalDay(addDays(dayKey, 1)).getTime() - 1);
}

/** The instant a record dated on `dayKey` is stored at. */
export function localNoon(dayKey: string): Date {
  const [y, m, d] = splitDayKey(dayKey);
  return zonedInstant(y, m, d, 12);
}

// ---------- calendar arithmetic (time-zone free) ----------

export function addDays(dayKey: string, days: number): string {
  const [y, m, d] = splitDayKey(dayKey);
  const t = new Date(Date.UTC(y, m - 1, d) + days * MS_PER_DAY);
  return `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

export function addMonths(monthKey: string, months: number): string {
  const [y, m] = splitMonthKey(monthKey);
  const t = new Date(Date.UTC(y, m - 1 + months, 1));
  return `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1)}`;
}

export const firstDayOfMonth = (monthKey: string): string => {
  splitMonthKey(monthKey);
  return `${monthKey}-01`;
};

export const lastDayOfMonth = (monthKey: string): string =>
  addDays(firstDayOfMonth(addMonths(monthKey, 1)), -1);

/** Whole calendar days from `fromKey` to `toKey` (negative if earlier). */
export function daysBetween(fromKey: string, toKey: string): number {
  const [y1, m1, d1] = splitDayKey(fromKey);
  const [y2, m2, d2] = splitDayKey(toKey);
  return Math.round(
    (Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / MS_PER_DAY,
  );
}

/** Calendar months from `fromMonth` to `toMonth` ("YYYY-MM"). */
export function monthsBetween(fromMonth: string, toMonth: string): number {
  const [y1, m1] = splitMonthKey(fromMonth);
  const [y2, m2] = splitMonthKey(toMonth);
  return (y2 - y1) * 12 + (m2 - m1);
}

/** Day `day` of `monthKey`, clamped to the month's last day (31 → Feb 28). */
export function dayInMonth(monthKey: string, day: number): string {
  const last = Number(lastDayOfMonth(monthKey).slice(8));
  return `${monthKey}-${pad(Math.min(Math.max(1, day), last))}`;
}

/** ISO weekday of a calendar day: Monday = 1 … Sunday = 7. */
export function isoWeekday(dayKey: string): number {
  const [y, m, d] = splitDayKey(dayKey);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() || 7;
}

// ---------- ranges ----------

export interface LocalRange {
  /** First local day, "YYYY-MM-DD". */
  from: string;
  /** Last local day, "YYYY-MM-DD" (inclusive). */
  to: string;
  /** 00:00:00.000 Bogotá on `from`. */
  start: Date;
  /** 23:59:59.999 Bogotá on `to`. */
  end: Date;
  /** "YYYY-MM" for a range inside one month, otherwise a range label. */
  period: string;
}

/**
 * "2026-12" when both days are in the same month; "2026-11 to 2026-12" for
 * whole months; otherwise "2026-11-15 to 2026-12-10".
 */
export function periodLabel(fromKey: string, toKey: string): string {
  const fromMonth = fromKey.slice(0, 7);
  const toMonth = toKey.slice(0, 7);
  if (fromMonth === toMonth) return fromMonth;
  const wholeMonths =
    fromKey === firstDayOfMonth(fromMonth) && toKey === lastDayOfMonth(toMonth);
  return wholeMonths ? `${fromMonth} to ${toMonth}` : `${fromKey} to ${toKey}`;
}

export function localRange(fromKey: string, toKey: string): LocalRange {
  const from = localDateKey(fromKey);
  const to = localDateKey(toKey);
  if (from > to) {
    throw new RangeError(
      `Invalid range: "from" (${from}) is after "to" (${to})`,
    );
  }
  return {
    from,
    to,
    start: startOfLocalDay(from),
    end: endOfLocalDay(to),
    period: periodLabel(from, to),
  };
}

/** The whole local month containing `value` (a Date, day key or month key). */
export function monthRange(value: Date | string): LocalRange {
  const month = isMonthKey(value) ? value : localMonthKey(value);
  return localRange(firstDayOfMonth(month), lastDayOfMonth(month));
}

/**
 * Turns API query params into a local range. Each param may be a day key or
 * a full ISO timestamp (read as the local day it falls on).
 * - from + to → those days
 * - only to   → first day of `to`'s month through `to`
 * - only from → `from` through today
 * - only date → the whole month containing `date`
 * - nothing   → null (all time)
 */
export function resolveRange(
  params: { from?: string; to?: string; date?: string },
  now: Date = new Date(),
): LocalRange | null {
  const from = params.from || undefined;
  const to = params.to || undefined;
  if (from && to) return localRange(localDateKey(from), localDateKey(to));
  if (to) {
    const toKey = localDateKey(to);
    return localRange(firstDayOfMonth(toKey.slice(0, 7)), toKey);
  }
  if (from) return localRange(localDateKey(from), todayKey(now));
  if (params.date) return monthRange(localDateKey(params.date));
  return null;
}

// ---------- persistence ----------

/**
 * Normalizes a date sent by a client before it is stored: a bare day key
 * becomes noon Bogotá of that day; anything else is parsed as an instant.
 * Returns undefined for unparseable input so validation can reject it.
 */
export function parseDateInput(value: unknown): Date | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? undefined : value;
  if (isDayKey(value)) {
    try {
      return localNoon(value);
    } catch {
      return undefined;
    }
  }
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}
