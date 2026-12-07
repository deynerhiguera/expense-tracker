import {
  addDays,
  dayInMonth,
  daysBetween,
  isoWeekday,
  monthsBetween,
  addMonths,
  endOfLocalDay,
  lastDayOfMonth,
  localDateKey,
  localMonthKey,
  localNoon,
  monthRange,
  parseDateInput,
  periodLabel,
  resolveRange,
  startOfLocalDay,
  todayKey,
} from './dates';

describe('dates (America/Bogota)', () => {
  describe('local day boundaries', () => {
    it('starts a day at 05:00 UTC and ends it at 04:59:59.999 UTC next day', () => {
      expect(startOfLocalDay('2026-12-01').toISOString()).toBe(
        '2026-12-01T05:00:00.000Z',
      );
      expect(endOfLocalDay('2026-12-31').toISOString()).toBe(
        '2027-01-01T04:59:59.999Z',
      );
    });

    it('stores a calendar day at noon Bogotá', () => {
      expect(localNoon('2026-12-01').toISOString()).toBe(
        '2026-12-01T17:00:00.000Z',
      );
    });
  });

  describe('localDateKey', () => {
    it('reads 23:00 Bogotá on the last day of a month as that day', () => {
      // 2026-12-31 23:00 in Bogotá is already 2027-01-01 in UTC.
      const lateNight = new Date('2027-01-01T04:00:00.000Z');
      expect(localDateKey(lateNight)).toBe('2026-12-31');
      expect(localMonthKey(lateNight)).toBe('2026-12');
    });

    it('reads 00:00 UTC as the previous local day', () => {
      expect(localDateKey(new Date('2026-12-01T00:00:00.000Z'))).toBe(
        '2026-11-30',
      );
    });

    it('passes day keys through and rejects impossible days', () => {
      expect(localDateKey('2026-02-28')).toBe('2026-02-28');
      expect(() => localDateKey('2026-02-30')).toThrow(RangeError);
      expect(() => localDateKey('nonsense')).toThrow(RangeError);
    });

    it('uses the local day for "today" late in the evening', () => {
      expect(todayKey(new Date('2026-12-07T02:30:00.000Z'))).toBe('2026-12-06');
    });
  });

  describe('calendar arithmetic', () => {
    it('adds days and months across year ends', () => {
      expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
      expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
      expect(addMonths('2026-11', 3)).toBe('2027-02');
      expect(addMonths('2026-01', -1)).toBe('2025-12');
      expect(lastDayOfMonth('2028-02')).toBe('2028-02-29');
    });

    it('counts days and months between calendar dates', () => {
      expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
      expect(daysBetween('2026-12-06', '2026-11-30')).toBe(-6);
      expect(monthsBetween('2026-11', '2027-02')).toBe(3);
    });

    it('clamps a payment day to the month and finds weekdays', () => {
      expect(dayInMonth('2026-02', 31)).toBe('2026-02-28');
      expect(dayInMonth('2026-12', 4)).toBe('2026-12-04');
      expect(isoWeekday('2026-12-06')).toBe(7); // Sunday
      expect(isoWeekday('2026-12-07')).toBe(1); // Monday
    });
  });

  describe('periodLabel', () => {
    it('labels a range inside one month with that month', () => {
      expect(periodLabel('2026-12-01', '2026-12-31')).toBe('2026-12');
      expect(periodLabel('2026-12-05', '2026-12-20')).toBe('2026-12');
    });

    it('labels whole months with a month range', () => {
      expect(periodLabel('2026-11-01', '2026-12-31')).toBe(
        '2026-11 to 2026-12',
      );
    });

    it('labels partial months with a day range', () => {
      expect(periodLabel('2026-11-15', '2026-12-10')).toBe(
        '2026-11-15 to 2026-12-10',
      );
    });
  });

  describe('resolveRange', () => {
    it('covers a full month in Bogotá time (the reported bug)', () => {
      const r = resolveRange({ from: '2026-12-01', to: '2026-12-31' })!;
      expect(r.period).toBe('2026-12');
      expect(r.from).toBe('2026-12-01');
      expect(r.to).toBe('2026-12-31');
      expect(r.start.toISOString()).toBe('2026-12-01T05:00:00.000Z');
      expect(r.end.toISOString()).toBe('2027-01-01T04:59:59.999Z');
    });

    it('covers a range that crosses months', () => {
      const r = resolveRange({ from: '2026-11-15', to: '2026-12-10' })!;
      expect(r.period).toBe('2026-11-15 to 2026-12-10');
      expect(r.start.toISOString()).toBe('2026-11-15T05:00:00.000Z');
      expect(r.end.toISOString()).toBe('2026-12-11T04:59:59.999Z');
    });

    it('includes 23:00 Bogotá on the last day and excludes it from the next month', () => {
      const lateNight = new Date('2027-01-01T04:00:00.000Z');
      const december = resolveRange({ from: '2026-12-01', to: '2026-12-31' })!;
      const january = resolveRange({ from: '2027-01-01', to: '2027-01-31' })!;
      expect(lateNight >= december.start && lateNight <= december.end).toBe(
        true,
      );
      expect(lateNight >= january.start && lateNight <= january.end).toBe(
        false,
      );
    });

    it('accepts ISO timestamps and reads them as their local day', () => {
      const r = resolveRange({
        from: '2026-12-01T05:00:00.000Z',
        to: '2027-01-01T04:59:59.999Z',
      })!;
      expect(r.from).toBe('2026-12-01');
      expect(r.to).toBe('2026-12-31');
    });

    it('fills in missing bounds', () => {
      const now = new Date('2026-12-06T15:00:00.000Z');
      expect(resolveRange({ to: '2026-12-20' }, now)?.from).toBe('2026-12-01');
      expect(resolveRange({ from: '2026-12-02' }, now)?.to).toBe('2026-12-06');
      expect(resolveRange({ date: '2026-12-15' }, now)?.period).toBe('2026-12');
      expect(resolveRange({}, now)).toBeNull();
      expect(resolveRange({ from: '', to: '' }, now)).toBeNull();
    });

    it('rejects a reversed range', () => {
      expect(() =>
        resolveRange({ from: '2026-12-31', to: '2026-12-01' }),
      ).toThrow(RangeError);
    });
  });

  describe('monthRange', () => {
    it('accepts month keys, day keys and instants', () => {
      expect(monthRange('2026-12').from).toBe('2026-12-01');
      expect(monthRange('2026-12-15').to).toBe('2026-12-31');
      expect(monthRange(new Date('2027-01-01T04:00:00.000Z')).period).toBe(
        '2026-12',
      );
    });
  });

  describe('parseDateInput', () => {
    it('stores day keys at noon Bogotá and keeps full timestamps', () => {
      expect(parseDateInput('2026-12-31')?.toISOString()).toBe(
        '2026-12-31T17:00:00.000Z',
      );
      expect(parseDateInput('2026-12-31T23:00:00-05:00')?.toISOString()).toBe(
        '2027-01-01T04:00:00.000Z',
      );
    });

    it('returns undefined for unparseable input', () => {
      expect(parseDateInput('2026-02-30')).toBeUndefined();
      expect(parseDateInput('soon')).toBeUndefined();
      expect(parseDateInput(undefined)).toBeUndefined();
    });
  });
});
