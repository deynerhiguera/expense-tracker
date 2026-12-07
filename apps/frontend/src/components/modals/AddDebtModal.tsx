import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Button, Input } from '../ui';
import { useDebtsStore } from '../../stores/debtsStore';
import { formatAmountInput, formatCurrency, parseAmountInput } from '../../utils/format';
import { localMonthKey, todayKey } from '../../utils/dates';

interface AddDebtModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const thisMonth = () => localMonthKey(new Date());
const todayDayOfMonth = () => String(Number(todayKey().slice(8)));

export const AddDebtModal: React.FC<AddDebtModalProps> = ({ isOpen, onClose }) => {
  const { addDebt } = useDebtsStore();
  const [form, setForm] = useState({
    name: '',
    monthlyAmount: '',
    totalMonths: '',
    startMonth: thisMonth(),
    paymentDay: todayDayOfMonth(),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === 'monthlyAmount' ? formatAmountInput(value) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const months = parseInt(form.totalMonths, 10);
    const day = parseInt(form.paymentDay, 10);
    if (!form.name || !form.monthlyAmount || !months || !form.startMonth || !day) {
      setError('All fields are required');
      return;
    }
    if (months < 1) {
      setError('Total months must be at least 1');
      return;
    }
    if (day < 1 || day > 31) {
      setError('Payment day must be between 1 and 31');
      return;
    }

    setLoading(true);
    try {
      await addDebt({
        name: form.name,
        monthlyAmount: parseAmountInput(form.monthlyAmount),
        totalMonths: months,
        startMonth: form.startMonth,
        paymentDay: day,
      });
      setForm({
        name: '',
        monthlyAmount: '',
        totalMonths: '',
        startMonth: thisMonth(),
        paymentDay: todayDayOfMonth(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save debt');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const preview =
    form.monthlyAmount && parseInt(form.totalMonths, 10) > 0
      ? parseAmountInput(form.monthlyAmount) * parseInt(form.totalMonths, 10)
      : 0;

  return (
    <div className="fixed inset-0 bg-zinc-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden w-full max-w-lg shadow-xl">
        <div className="window-chrome flex items-center justify-between px-4 py-2">
          <div className="flex items-center gap-2">
            <span className="dot bg-rose-400" />
            <span className="dot bg-amber-400" />
            <span className="dot bg-emerald-400" />
            <span className="mono text-xs text-zinc-500 ml-2">new-debt.json</span>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-900">
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          {error && (
            <div className="mono text-xs bg-rose-50 border border-rose-200 text-rose-700 p-2 rounded">
              // error: {error}
            </div>
          )}
          <Input
            label="name"
            placeholder="e.g. Cooperative personal loan"
            name="name"
            value={form.name}
            onChange={handleChange}
            required
          />
          <Input
            label="monthly installment (COP)"
            type="text"
            inputMode="numeric"
            placeholder="0"
            name="monthlyAmount"
            value={form.monthlyAmount}
            onChange={handleChange}
            required
          />
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="total months"
              type="number"
              min={1}
              placeholder="e.g. 24"
              name="totalMonths"
              value={form.totalMonths}
              onChange={handleChange}
              required
            />
            <Input
              label="due day"
              type="number"
              min={1}
              max={31}
              placeholder="e.g. 4"
              name="paymentDay"
              value={form.paymentDay}
              onChange={handleChange}
              required
            />
            <Input
              label="first payment"
              type="month"
              name="startMonth"
              value={form.startMonth}
              onChange={handleChange}
              required
            />
          </div>
          {preview > 0 && (
            <div className="mono text-[11px] text-zinc-500 bg-zinc-50 border border-zinc-200 rounded p-2">
              total debt:{' '}
              <span className="font-semibold text-zinc-900 tabular-nums">
                {formatCurrency(preview)}
              </span>{' '}
              over {form.totalMonths} months
            </div>
          )}
          <div className="flex gap-2 justify-end pt-2 border-t border-zinc-100">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={loading}>
              {loading ? 'saving…' : 'commit'}
              <span className="text-violet-200 ml-1">↵</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
