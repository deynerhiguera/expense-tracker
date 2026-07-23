import React from 'react';
import { formatCurrency } from '../../utils/format';

export interface TopExpenseDatum {
  description: string;
  amount: number;
  category: string;
  paid: number;
  unpaid: number;
}

interface TopExpensesListProps {
  data: TopExpenseDatum[];
  limit?: number;
  emptyText?: string;
}

const accent = (name: string) => {
  const palette = [
    'bg-violet-500', 'bg-sky-500', 'bg-emerald-500',
    'bg-amber-500', 'bg-rose-500', 'bg-pink-500',
    'bg-indigo-500', 'bg-teal-500',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash + name.charCodeAt(i)) % palette.length;
  return palette[hash];
};

export const TopExpensesList: React.FC<TopExpensesListProps> = ({
  data,
  limit = 5,
  emptyText = '// no data yet',
}) => {
  const filtered = data.filter((d) => d.amount > 0);
  if (filtered.length === 0) {
    return (
      <div className="py-12 text-center mono text-xs text-zinc-400">
        {emptyText}
      </div>
    );
  }
  const sorted = [...filtered]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit);
  const maxAmount = sorted[0]?.amount ?? 1;

  return (
    <ol className="space-y-3">
      {sorted.map((item, i) => {
        const paidPct = item.amount > 0 ? (item.paid / item.amount) * 100 : 100;
        const unpaidPct = 100 - paidPct;
        const widthPct = (item.amount / maxAmount) * 100;
        const a = accent(item.category);
        return (
          <li key={item.description + i} className="group">
            <div className="flex items-center gap-2 text-sm mono mb-1.5">
              <span className="text-zinc-400 text-[10px] tabular-nums w-5 shrink-0">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="font-medium text-zinc-900 truncate flex-1">
                {item.description}
              </span>
              <span className="font-semibold text-zinc-900 tabular-nums whitespace-nowrap">
                {formatCurrency(item.amount)}
              </span>
            </div>
            <div className="flex gap-0.5 ml-7">
              <div
                className="h-2.5 bg-zinc-100 rounded overflow-hidden flex"
                style={{ width: `${widthPct}%`, minWidth: 4 }}
              >
                <div
                  style={{ width: `${paidPct}%` }}
                  className={`${a} h-full`}
                  title={`paid ${formatCurrency(item.paid)}`}
                />
                {unpaidPct > 0 && (
                  <div
                    style={{ width: `${unpaidPct}%` }}
                    className="bg-rose-400 h-full"
                    title={`unpaid ${formatCurrency(item.unpaid)}`}
                  />
                )}
              </div>
              <div className="flex-1" />
            </div>
            <div className="flex items-center gap-3 mono text-[10px] mt-1 ml-7 text-zinc-500">
              <span className="flex items-center gap-1 capitalize">
                <span
                  className={`dot ${a}`}
                  style={{ width: 6, height: 6 }}
                />
                {item.category}
              </span>
              <span className="text-zinc-700">paid {formatCurrency(item.paid)}</span>
              {item.unpaid > 0 && (
                <span className="text-rose-600">
                  unpaid {formatCurrency(item.unpaid)}{' '}
                  <span className="text-rose-500/70">
                    ({unpaidPct.toFixed(0)}%)
                  </span>
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
};
