import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Debt } from '../../../services/debtsService';
import { PaidOffSection } from './DebtsList';

const noop = () => undefined;

const slendy: Debt = {
  _id: 'slendy',
  name: "Slendy's loan",
  paymentDay: 4,
  installments: [
    { period: '2026-10', amount: 474222, paid: true },
    { period: '2026-11', amount: 474223, paid: true },
  ],
  lastPaymentDate: '2026-12-03T17:00:00.000Z',
};

const archived: Debt = {
  _id: 'laptop',
  name: 'Old laptop',
  paymentDay: 5,
  installments: [{ period: '2026-01', amount: 100000, paid: true }],
  archivedAt: '2026-12-01T12:00:00.000Z',
  lastPaymentDate: null,
};

const render = (debts: Debt[]) =>
  renderToStaticMarkup(
    <PaidOffSection debts={debts} onRestore={noop} onDelete={noop} />,
  );

describe('Paid off section', () => {
  it('is collapsed by default', () => {
    const html = render([slendy]);
    expect(html).toMatch(/^<details[^>]*data-testid="paid-off"/);
    expect(html).not.toMatch(/<details[^>]*\sopen/);
  });

  it('shows name, total paid, installments and last payment of a paid-off debt', () => {
    const html = render([slendy]);
    expect(html).toContain('Slendy&#x27;s loan');
    expect(html).toContain('paid off');
    expect(html).toContain('2 installments');
    expect(html).toContain('last payment Dec 3, 2026');
    expect(html).toMatch(/948\.445/); // COP amounts keep es-CO formatting
  });

  it('marks archived debts as deleted, with a restore button', () => {
    const html = render([archived]);
    expect(html).toContain('data-status="archived"');
    expect(html).toContain('deleted');
    expect(html).toContain('restore');
    expect(html).toContain('last payment —');
  });

  it('renders nothing when there are no closed debts', () => {
    expect(render([])).toBe('');
  });
});
