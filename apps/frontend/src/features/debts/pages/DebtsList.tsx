import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Check,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Pencil,
  RotateCcw,
  Archive,
} from 'lucide-react';
import { Card, Button, Badge, Stat } from '../../../components/ui';
import { AddDebtModal } from '../../../components/modals/AddDebtModal';
import { useDebtsStore } from '../../../stores/debtsStore';
import type { Debt, Installment } from '../../../services/debtsService';
import { formatCompact, formatCurrency } from '../../../utils/format';
import { todayKey } from '../../../utils/dates';
import {
  closedDebtSummary,
  debtId,
  debtTotals,
  installmentDueKey,
  installmentDueLabel,
  overdueInstallments,
  splitDebts,
} from '../../../utils/debts';

interface DebtStats {
  total: number;
  paidAmount: number;
  remaining: number;
  paidCount: number;
  count: number;
  overdue: Installment[];
  upToDate: boolean;
  finished: boolean;
  progress: number;
  uniformAmount: number | null; // the shared installment amount, or null if irregular
}

const computeDebt = (debt: Debt, today: string): DebtStats => {
  const inst = debt.installments;
  const total = inst.reduce((s, i) => s + i.amount, 0);
  const paidAmount = inst.reduce((s, i) => s + (i.paid ? i.amount : 0), 0);
  const paidCount = inst.filter((i) => i.paid).length;
  const overdue = overdueInstallments(debt, today);
  const amounts = new Set(inst.map((i) => i.amount));
  return {
    total,
    paidAmount,
    remaining: total - paidAmount,
    paidCount,
    count: inst.length,
    overdue,
    upToDate: overdue.length === 0,
    finished: inst.length > 0 && paidCount === inst.length,
    progress: total > 0 ? (paidAmount / total) * 100 : 0,
    uniformAmount: amounts.size === 1 ? [...amounts][0] : null,
  };
};

export const DebtsList: React.FC = () => {
  const { debts, fetchDebts, togglePeriod, deleteDebt, restoreDebt, updateDebt } =
    useDebtsStore();
  const [showModal, setShowModal] = useState(false);
  const today = todayKey();

  useEffect(() => {
    fetchDebts();
  }, [fetchDebts]);

  const { active, closed } = useMemo(() => splitDebts(debts), [debts]);
  const stats = useMemo(
    () => active.map((d) => ({ debt: d, s: computeDebt(d, today) })),
    [active, today],
  );
  // Paid-off debts count in "total paid" only; archived ones in nothing.
  const totals = useMemo(() => debtTotals(debts, today), [debts, today]);

  const handleDelete = async (id: string, name: string) => {
    if (
      !window.confirm(
        `Delete "${name}"? It moves to the "Paid off" section marked as deleted, ` +
          'keeping its payment history. Its unpaid installments stop counting. You can restore it.',
      )
    )
      return;
    await deleteDebt(id);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <Badge variant="violet">~/debts</Badge>
          <h1 className="mono text-3xl font-bold text-zinc-900 tracking-tight mt-1">
            Monthly debts
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            {active.length} active {active.length === 1 ? 'plan' : 'plans'} ·{' '}
            {totals.behind > 0 ? (
              <span className="text-rose-600">{totals.behind} behind</span>
            ) : (
              <span className="text-emerald-600">all up to date</span>
            )}
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
          <Plus size={13} />
          <span>new debt</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          label="total remaining"
          value={formatCurrency(totals.totalRemaining)}
          hint="across active plans"
          accent="rose"
        />
        <Stat
          label="total paid"
          value={formatCurrency(totals.totalPaid)}
          hint="installments cleared, paid-off included"
          accent="emerald"
        />
        <Stat
          label="next payment"
          value={formatCurrency(totals.nextPayment)}
          hint="upcoming installments"
          accent="violet"
        />
        <Stat
          label="behind"
          value={String(totals.behind)}
          hint={totals.behind > 0 ? 'plans overdue' : 'you are current'}
          accent={totals.behind > 0 ? 'amber' : 'sky'}
        />
      </div>

      {active.length === 0 ? (
        <Card title="// debts.json" subtitle="monthly installment plans">
          <div className="py-12 text-center mono text-xs text-zinc-400">
            <span className="text-violet-500">{'/**'}</span> no active debts — add
            a plan ↑ <span className="text-violet-500">{'**/'}</span>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {stats.map(({ debt, s }) => (
            <DebtCard
              key={debtId(debt)}
              debt={debt}
              s={s}
              today={today}
              onToggle={(period) => togglePeriod(debtId(debt), period)}
              onDelete={() => handleDelete(debtId(debt), debt.name)}
              onPaymentDay={(paymentDay) => updateDebt(debtId(debt), { paymentDay })}
            />
          ))}
        </div>
      )}

      <PaidOffSection debts={closed} onRestore={restoreDebt} onDelete={handleDelete} />

      <AddDebtModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────
// Paid off — fully paid and archived (deleted) debts, collapsed by default
// ─────────────────────────────────────────────────────────────────────────

export const PaidOffSection: React.FC<{
  debts: Debt[];
  onRestore: (id: string) => void;
  onDelete: (id: string, name: string) => void;
}> = ({ debts, onRestore, onDelete }) => {
  if (debts.length === 0) return null;
  const rows = debts.map(closedDebtSummary);
  return (
    <details className="group bg-white border border-zinc-200 rounded-lg" data-testid="paid-off">
      <summary className="cursor-pointer select-none px-5 py-3 mono text-sm font-semibold text-zinc-900 flex items-center justify-between">
        <span>// paid off ({rows.length})</span>
        <span className="mono text-[11px] text-zinc-400 group-open:hidden">show</span>
        <span className="mono text-[11px] text-zinc-400 hidden group-open:inline">hide</span>
      </summary>
      <ul className="divide-y divide-zinc-100 border-t border-zinc-100">
        {rows.map((r) => (
          <li
            key={r.id}
            data-status={r.status}
            className="px-5 py-3 flex items-center justify-between gap-3 flex-wrap"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`font-medium truncate ${
                    r.status === 'archived' ? 'text-zinc-400 line-through' : 'text-zinc-900'
                  }`}
                >
                  {r.name}
                </span>
                {r.status === 'archived' ? (
                  <span className="pill bg-zinc-100 text-zinc-600 inline-flex items-center gap-1">
                    <Archive size={10} /> deleted
                  </span>
                ) : (
                  <span className="pill pill-positive inline-flex items-center gap-1">
                    <CheckCircle2 size={10} /> paid off
                  </span>
                )}
              </div>
              <div className="mono text-[11px] text-zinc-500 mt-0.5">
                {r.status === 'archived'
                  ? `${r.paidInstallments}/${r.installments} installments paid`
                  : `${r.installments} installments`}
                {' · last payment '}
                {r.lastPayment ?? '—'}
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="mono text-sm font-semibold tabular-nums text-emerald-600">
                {formatCurrency(r.totalPaid)}
                <span className="text-[10px] font-normal text-zinc-400 ml-1">paid</span>
              </span>
              {r.status === 'archived' ? (
                <button
                  onClick={() => onRestore(r.id)}
                  className="mono text-xs text-zinc-500 hover:text-emerald-700 inline-flex items-center gap-1"
                >
                  <RotateCcw size={11} />
                  restore
                </button>
              ) : (
                <button
                  onClick={() => onDelete(r.id, r.name)}
                  className="mono text-xs text-zinc-400 hover:text-rose-600 inline-flex items-center gap-1"
                >
                  <Trash2 size={11} />
                  delete
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
};

// ─────────────────────────────────────────────────────────────────────────
// Debt card — header, progress bar, and the clickable month grid
// ─────────────────────────────────────────────────────────────────────────

const StatusBadge: React.FC<{ s: DebtStats }> = ({ s }) => {
  if (s.finished)
    return (
      <span className="pill pill-positive inline-flex items-center gap-1">
        <CheckCircle2 size={11} /> paid off
      </span>
    );
  if (s.upToDate)
    return (
      <span className="pill pill-positive inline-flex items-center gap-1">
        <Check size={11} /> up to date
      </span>
    );
  return (
    <span className="pill pill-negative inline-flex items-center gap-1">
      <AlertTriangle size={11} /> {s.overdue.length} behind
    </span>
  );
};

// Inline editor for the day of the month installments are due. Saving moves
// the unpaid installments' expenses to the new day; paid ones keep theirs.
const PaymentDayEditor: React.FC<{
  value: number;
  onSave: (day: number) => Promise<void>;
}> = ({ value, onSave }) => {
  const [editing, setEditing] = useState(false);
  const [day, setDay] = useState(value);
  const [saving, setSaving] = useState(false);

  if (!editing) {
    return (
      <button
        onClick={() => {
          setDay(value);
          setEditing(true);
        }}
        title="Change the payment day"
        className="mono text-xs text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1"
      >
        due day {value}
        <Pencil size={10} />
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 mono text-xs">
      <label htmlFor="payment-day" className="text-zinc-500">
        due day
      </label>
      <select
        id="payment-day"
        value={day}
        onChange={(e) => setDay(Number(e.target.value))}
        className="border border-zinc-200 rounded px-1 py-0.5 bg-white"
      >
        {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>
      <button
        disabled={saving}
        onClick={async () => {
          setSaving(true);
          try {
            if (day !== value) await onSave(day);
            setEditing(false);
          } finally {
            setSaving(false);
          }
        }}
        className="px-1.5 py-0.5 rounded border border-emerald-300 text-emerald-700 bg-emerald-50 disabled:opacity-50"
      >
        save
      </button>
      <button onClick={() => setEditing(false)} className="text-zinc-400 hover:text-zinc-700">
        cancel
      </button>
    </span>
  );
};

const DebtCard: React.FC<{
  debt: Debt;
  s: DebtStats;
  today: string; // "YYYY-MM-DD"
  onToggle: (period: string) => void;
  onDelete: () => void;
  onPaymentDay: (day: number) => Promise<void>;
}> = ({ debt, s, today, onToggle, onDelete, onPaymentDay }) => {
  const amountLabel = s.uniformAmount
    ? `${formatCurrency(s.uniformAmount)}/mo`
    : 'irregular plan';

  return (
    <Card
      title={`// ${debt.name}`}
      subtitle={`${amountLabel} · ${s.paidCount}/${s.count} installments`}
      actions={
        <div className="flex items-center gap-3">
          <PaymentDayEditor value={debt.paymentDay} onSave={onPaymentDay} />
          <StatusBadge s={s} />
          <button
            onClick={onDelete}
            className="mono text-xs text-zinc-400 hover:text-rose-600 inline-flex items-center gap-1 transition-colors"
          >
            <Trash2 size={11} />
            delete
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Remaining vs total */}
        <div className="flex items-baseline justify-between pb-3 border-b border-zinc-100">
          <div>
            <div className="mono text-[10px] uppercase tracking-wider text-zinc-500">
              remaining
            </div>
            <div
              className={`mono text-2xl font-bold tabular-nums mt-0.5 ${
                s.finished ? 'text-emerald-600' : 'text-zinc-900'
              }`}
            >
              {formatCurrency(s.remaining)}
            </div>
          </div>
          <div className="text-right mono text-[11px] text-zinc-500">
            <div>
              paid{' '}
              <span className="font-semibold text-emerald-600 tabular-nums">
                {formatCurrency(s.paidAmount)}
              </span>
            </div>
            <div>
              of{' '}
              <span className="font-semibold text-zinc-700 tabular-nums">
                {formatCurrency(s.total)}
              </span>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div>
          <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                s.finished ? 'bg-emerald-500' : 'bg-[color:var(--accent)]'
              }`}
              style={{ width: `${s.progress}%` }}
            />
          </div>
          <div className="mono text-[10px] text-zinc-400 mt-1">
            {s.progress.toFixed(0)}% paid
          </div>
        </div>

        {/* Month grid — click to mark an installment paid/unpaid */}
        <div>
          <div className="mono text-[10px] uppercase tracking-wider text-zinc-400 mb-2 flex items-center gap-1.5">
            <Clock size={11} /> installments — click to toggle paid
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 gap-1.5">
            {debt.installments.map((inst, i) => {
              const dueKey = installmentDueKey(inst.period, debt.paymentDay);
              const dueLabel = installmentDueLabel(inst.period, debt.paymentDay);
              const overdue = !inst.paid && dueKey < today;
              const cls = inst.paid
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
                : overdue
                  ? 'bg-rose-50 border-rose-300 text-rose-600 hover:bg-rose-100'
                  : 'bg-white border-zinc-200 text-zinc-500 hover:border-zinc-300';
              const isThisMonth = inst.period === today.slice(0, 7);
              return (
                <button
                  key={inst.period}
                  onClick={() => onToggle(inst.period)}
                  title={`Installment ${i + 1} · due ${dueLabel} · ${formatCurrency(inst.amount)}`}
                  className={`mono rounded border px-1.5 py-1.5 flex flex-col items-center gap-0.5 transition-colors ${cls} ${
                    isThisMonth ? 'ring-1 ring-[color:var(--accent)]' : ''
                  }`}
                >
                  <span className="text-[10px] tabular-nums whitespace-nowrap">
                    {dueLabel}
                  </span>
                  <span className="text-[9px] tabular-nums opacity-70">
                    {formatCompact(inst.amount)}
                  </span>
                  {inst.paid ? (
                    <Check size={11} />
                  ) : overdue ? (
                    <AlertTriangle size={11} />
                  ) : (
                    <span className="text-[9px] text-zinc-300">·</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
};
