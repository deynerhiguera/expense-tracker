import { describe, expect, it } from 'vitest';
import type { Debt } from '../services/debtsService';
import {
  closedDebtSummary,
  debtStatus,
  debtTotals,
  installmentDueLabel,
  splitDebts,
} from './debts';

const debt = (
  name: string,
  paymentDay: number,
  schedule: [period: string, amount: number, paid: boolean][],
  extra: Partial<Debt> = {},
): Debt => ({
  _id: name,
  name,
  paymentDay,
  installments: schedule.map(([period, amount, paid]) => ({ period, amount, paid })),
  ...extra,
});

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

describe('paid-off and archived debts', () => {
  const today = '2026-12-10';
  const slendy = debt("Slendy's loan", 4, [
    ['2026-10', 474222, true],
    ['2026-11', 474223, true],
  ], { lastPaymentDate: '2026-12-03T17:00:00.000Z' });
  const moto = debt('Motorcycle loan', 26, [
    ['2026-10', 178000, false], // overdue
    ['2026-11', 178000, true],
    ['2027-01', 178000, false],
  ]);
  const mom = debt("Mom's cooperative", 15, [
    ['2026-11', 172000, true],
    ['2026-12', 172000, false],
  ]);
  const archived = debt('Old laptop', 5, [
    ['2026-01', 100000, true],
    ['2026-02', 100000, false],
  ], { archivedAt: '2026-12-01T12:00:00.000Z', lastPaymentDate: '2026-01-05T17:00:00.000Z' });

  it('classifies each debt', () => {
    expect([slendy, moto, mom, archived].map(debtStatus)).toEqual([
      'paid-off',
      'active',
      'active',
      'archived',
    ]);
  });

  it('moves a paid-off debt and an archived one out of the active list', () => {
    const { active, closed } = splitDebts([slendy, moto, archived, mom]);
    expect(active.map((d) => d.name)).toEqual(['Motorcycle loan', "Mom's cooperative"]);
    expect(closed.map((d) => d.name)).toEqual(["Slendy's loan", 'Old laptop']);
  });

  it('counts paid-off debts in total paid only, and archived ones nowhere', () => {
    expect(debtTotals([slendy, moto, mom, archived], today)).toEqual({
      totalPaid: 474222 + 474223 + 178000 + 172000,
      totalRemaining: 178000 * 2 + 172000,
      behind: 1, // Motorcycle loan; Slendy's isn't, archived isn't
      nextPayment: 178000 + 172000,
    });
  });

  it('summarizes a closed debt with the date of its last payment', () => {
    expect(closedDebtSummary(slendy)).toEqual({
      id: "Slendy's loan",
      name: "Slendy's loan",
      status: 'paid-off',
      totalPaid: 948445,
      installments: 2,
      paidInstallments: 2,
      lastPayment: 'Dec 3, 2026',
    });
    expect(closedDebtSummary(archived)).toMatchObject({
      status: 'archived',
      totalPaid: 100000,
      paidInstallments: 1,
      installments: 2,
      lastPayment: 'Jan 5, 2026',
    });
  });
});
