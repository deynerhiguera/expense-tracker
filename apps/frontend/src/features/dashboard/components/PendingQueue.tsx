import React from 'react';
import { Check, Clock, AlertCircle, RotateCcw } from 'lucide-react';
import { Card } from '../../../components/ui';
import { formatCurrency, formatDate } from '../../../utils/format';
import { type Expense } from '../../../services/expensesService';

interface PendingQueueProps {
  expenses: Expense[];
  onTogglePaid?: (id: string) => void;
  showAll?: boolean;
}

const accentColor = (name: string) => {
  const palette = [
    'bg-violet-100 text-violet-700',
    'bg-sky-100 text-sky-700',
    'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-700',
    'bg-rose-100 text-rose-700',
    'bg-pink-100 text-pink-700',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash + name.charCodeAt(i)) % palette.length;
  return palette[hash];
};

export const PendingQueue: React.FC<PendingQueueProps> = ({
  expenses,
  onTogglePaid,
  showAll = false,
}) => {
  const list = showAll ? expenses : expenses.filter((e) => !e.paid);
  const total = list.reduce((s, e) => s + e.amount, 0);
  const unpaidTotal = expenses
    .filter((e) => !e.paid)
    .reduce((s, e) => s + e.amount, 0);
  const sorted = [...list].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  if (list.length === 0) {
    return (
      <Card title="// pending.queue" subtitle="awaiting payment">
        <div className="py-8 text-center mono text-xs text-zinc-400">
          <Check size={20} className="mx-auto mb-2 text-emerald-500" />
          <span style={{ color: 'var(--accent)' }}>{'/**'}</span> queue is empty —
          everything is paid <span style={{ color: 'var(--accent)' }}>{'**/'}</span>
        </div>
      </Card>
    );
  }

  return (
    <Card
      title="// pending.queue"
      subtitle={`${list.length} items · ${showAll ? 'all' : 'awaiting payment'}`}
      actions={
        !showAll && unpaidTotal > 0 ? (
          <span className="pill pill-negative flex items-center gap-1">
            <Clock size={10} />
            {formatCurrency(unpaidTotal)}
          </span>
        ) : null
      }
      noPadding
    >
      <div className="divide-y divide-zinc-100">
        {sorted.map((e) => {
          const id = e.id ?? e._id ?? '';
          const daysOld = Math.max(
            0,
            Math.floor(
              (Date.now() - new Date(e.date).getTime()) /
                (1000 * 60 * 60 * 24)
            )
          );
          const overdue = daysOld > 30 && !e.paid;
          // Calendar days until the bill's date (future bills: "due in 2d").
          const due = new Date(e.date);
          const startToday = new Date();
          startToday.setHours(0, 0, 0, 0);
          const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
          const daysAhead = Math.round(
            (dueDay.getTime() - startToday.getTime()) / (1000 * 60 * 60 * 24),
          );
          const isPaid = Boolean(e.paid);
          return (
            <div
              key={id}
              className={`flex items-center gap-4 px-5 py-2.5 hover:bg-zinc-50 transition-colors group ${
                isPaid ? 'opacity-60' : ''
              }`}
            >
              <span
                className={`dot shrink-0 ${
                  isPaid ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
              <div className="flex-1 min-w-0 grid grid-cols-[1fr_140px_120px] gap-3 items-center">
                <div className="min-w-0">
                  <span
                    className={`font-medium truncate block ${
                      isPaid
                        ? 'text-zinc-500 line-through decoration-zinc-300'
                        : 'text-zinc-900'
                    }`}
                  >
                    {e.description}
                  </span>
                  <span className="mono text-[10px] text-zinc-500">
                    {isPaid ? (
                      <span className="text-emerald-600">
                        paid · {daysOld}d ago
                      </span>
                    ) : overdue ? (
                      <span className="text-rose-600">
                        <AlertCircle size={9} className="inline mr-0.5" />
                        overdue · {daysOld}d
                      </span>
                    ) : daysAhead > 0 ? (
                      `due in ${daysAhead}d`
                    ) : daysAhead === 0 ? (
                      'due today'
                    ) : (
                      `${daysOld}d ago`
                    )}
                  </span>
                </div>
                <span className={`pill ${accentColor(e.category)} justify-self-start`}>
                  {e.category}
                </span>
                <span className="mono text-xs text-zinc-500 whitespace-nowrap justify-self-start">
                  {formatDate(e.date)}
                </span>
              </div>
              <span
                className={`font-semibold tabular-nums whitespace-nowrap ${
                  isPaid ? 'text-zinc-400 line-through' : 'text-rose-600'
                }`}
              >
                -{formatCurrency(e.amount)}
              </span>
              {onTogglePaid && (
                <button
                  onClick={() => onTogglePaid(id)}
                  className={`mono text-[11px] uppercase tracking-wider px-2.5 py-1 rounded border transition-colors flex items-center gap-1 ${
                    isPaid
                      ? 'border-zinc-300 text-zinc-500 bg-white hover:bg-zinc-50 hover:border-zinc-400 opacity-70 group-hover:opacity-100'
                      : 'border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 hover:border-emerald-400 opacity-70 group-hover:opacity-100'
                  }`}
                  title={isPaid ? 'Mark as unpaid' : 'Mark as paid'}
                >
                  {isPaid ? (
                    <>
                      <RotateCcw size={11} />
                      undo
                    </>
                  ) : (
                    <>
                      <Check size={11} />
                      pay
                    </>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
};
