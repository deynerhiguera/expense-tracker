import { BadRequestException } from '@nestjs/common';
import { LocalRange, monthRange, resolveRange } from './dates';

// The date helpers throw RangeError on bad input; surface that as a 400.
function asBadRequest<T>(fn: () => T): T {
  try {
    return fn();
  } catch (err) {
    if (err instanceof RangeError) throw new BadRequestException(err.message);
    throw err;
  }
}

/** from/to/date query params → local Bogotá range, or null for all time. */
export const rangeFromQuery = (query: {
  from?: string;
  to?: string;
  date?: string;
}): LocalRange | null => asBadRequest(() => resolveRange(query));

/** The local month containing `date` (current month when missing). */
export const monthFromQuery = (date?: string): LocalRange =>
  asBadRequest(() => monthRange(date || new Date()));
