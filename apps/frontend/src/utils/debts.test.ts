import { describe, expect, it } from 'vitest';
import { installmentDueLabel } from './debts';

describe('installment due labels', () => {
  it('reads in English with the full due date, not "dic de 25"', () => {
    expect(installmentDueLabel('2025-12', 14)).toBe('Dec 14, 2025');
    expect(installmentDueLabel('2026-06', 14)).toBe('Jun 14, 2026');
  });

  it("uses each debt's own payment day", () => {
    expect(installmentDueLabel('2026-11', 26)).toBe('Nov 26, 2026'); // Motorcycle loan
    expect(installmentDueLabel('2026-12', 14)).toBe('Dec 14, 2026'); // Mom's cooperative before
    expect(installmentDueLabel('2026-12', 15)).toBe('Dec 15, 2026'); // …and after the change
  });

  it("clamps to the month's last day", () => {
    expect(installmentDueLabel('2027-02', 31)).toBe('Feb 28, 2027');
  });
});
