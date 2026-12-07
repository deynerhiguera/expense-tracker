import React from 'react';
import { AlertTriangle, Check, Landmark } from 'lucide-react';
import { Card } from '../../../components/ui';
import { useDebtsStore } from '../../../stores/debtsStore';
import type { OpenInstallment, OpenInstallments } from '../../../utils/installments';
import { formatCurrency, formatDate } from '../../../utils/format';
import { APP_TIME_ZONE, firstDayOfMonth, localNoon } from '../../../utils/dates';

const monthLabel = (period: string): string =>
  localNoon(firstDayOfMonth(period))
    .toLocaleDateString('es-CO', { timeZone: APP_TIME_ZONE, month: 'short', year: '2-digit' })
    .replace('.', '');

// Bridge between the debts page and the expenses list: every unpaid
// installment that weighs on the selected period, with a one-click "pay"
// that marks it paid on the debts page and records it as an expense here.
export const InstallmentsToPay: React.FC<{ open: OpenInstallments }> = ({ open }) => {
  const togglePeriod = useDebtsStore((s) => s.togglePeriod);
  const [busy, setBusy] = React.useState<string | null>(null);

  const items = [...open.behind, ...open.due];
  if (items.length === 0) return null;

  const pay = async (item: OpenInstallment) => {
    const key = `${item.debtId}:${item.installment.period}`;
    setBusy(key);
    try {
      await togglePeriod(item.debtId, item.installment.period);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card
      title="// installments to pay"
      subtitle={
        `${formatCurrency(open.dueTotal)} due this period` +
        (open.behind.length > 0
          ? ` · ${formatCurrency(open.behindTotal)} behind`
          : '')
      }
    >
      <ul className="divide-y divide-zinc-100">
        {items.map((item) => {
          const key = `${item.debtId}:${item.installment.period}`;
          return (
            <li key={key} className="flex items-center justify-between gap-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                {item.behind ? (
                  <AlertTriangle size={13} className="text-rose-500 shrink-0" />
                ) : (
                  <Landmark size={13} className="text-zinc-400 shrink-0" />
                )}
                <span className="font-medium text-zinc-900 truncate">
                  {item.debtName}
                </span>
                <span
                  className={`mono text-[11px] whitespace-nowrap ${
                    item.behind ? 'text-rose-600' : 'text-zinc-500'
                  }`}
                >
                  {monthLabel(item.installment.period)} · due{' '}
                  {formatDate(item.due)}
                  {item.behind && ' · behind'}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="mono font-semibold tabular-nums text-rose-600">
                  -{formatCurrency(item.installment.amount)}
                </span>
                <button
                  onClick={() => pay(item)}
                  disabled={busy === key}
                  className="mono text-xs px-2 py-1 rounded border border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <Check size={11} />
                  pay
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};
