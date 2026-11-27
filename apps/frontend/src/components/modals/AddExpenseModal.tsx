import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import { Button, Input, CategorySelect } from '../ui';
import { useExpenseStore } from '../../stores/expenseStore';
import { formatAmountInput, parseAmountInput } from '../../utils/format';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const Toggle: React.FC<{ value: boolean; onChange: (v: boolean) => void }> = ({
  value,
  onChange,
}) => (
  <div className="flex items-center gap-2">
    <button
      type="button"
      onClick={() => onChange(true)}
      className={`mono text-xs px-3 py-1.5 rounded-md transition-colors flex items-center gap-1 ${
        value
          ? 'bg-emerald-600 text-white border border-emerald-600'
          : 'bg-white text-zinc-600 border border-zinc-200 hover:border-emerald-300'
      }`}
    >
      <Check size={11} />
      paid
    </button>
    <button
      type="button"
      onClick={() => onChange(false)}
      className={`mono text-xs px-3 py-1.5 rounded-md transition-colors flex items-center gap-1 ${
        !value
          ? 'bg-rose-600 text-white border border-rose-600'
          : 'bg-white text-zinc-600 border border-zinc-200 hover:border-rose-300'
      }`}
    >
      ◷
      unpaid
    </button>
  </div>
);

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({ isOpen, onClose }) => {
  const { addExpense } = useExpenseStore();
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    category: '',
    date: new Date().toISOString().split('T')[0],
    paid: false,
    yearly: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'amount' ? formatAmountInput(value) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!formData.description || !formData.amount || !formData.category || !formData.date) {
      setError('All fields are required');
      return;
    }

    setLoading(true);
    try {
      await addExpense({
        description: formData.description,
        amount: parseAmountInput(formData.amount),
        category: formData.category,
        date: formData.date,
        paid: formData.paid,
        yearly: formData.yearly,
      });
      setFormData({
        description: '',
        amount: '',
        category: '',
        date: new Date().toISOString().split('T')[0],
        paid: false,
        yearly: false,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-zinc-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden w-full max-w-lg shadow-xl">
        <div className="window-chrome flex items-center justify-between px-4 py-2">
          <div className="flex items-center gap-2">
            <span className="dot bg-rose-400" />
            <span className="dot bg-amber-400" />
            <span className="dot bg-emerald-400" />
            <span className="mono text-xs text-zinc-500 ml-2">
              new-expense.json
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-900"
          >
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
            label="description"
            placeholder="e.g. Rent"
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
          />
          <Input
            label="amount (COP)"
            type="text"
            inputMode="numeric"
            placeholder="0"
            name="amount"
            value={formData.amount}
            onChange={handleChange}
            required
          />
          <div>
            <label className="mono block text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-1.5">
              category
              <span className="text-rose-500 ml-0.5">*</span>
            </label>
            <CategorySelect
              value={formData.category}
              onChange={(v) => setFormData((p) => ({ ...p, category: v }))}
              placeholder="select a category"
            />
          </div>
          <Input
            label={formData.yearly ? 'due date' : 'date'}
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            required
          />
          <label className="flex items-center gap-2 mono text-[11px] text-zinc-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formData.yearly}
              onChange={(e) =>
                setFormData((p) => ({ ...p, yearly: e.target.checked }))
              }
              className="accent-[color:var(--accent)]"
            />
            <span className="uppercase tracking-wider font-medium">yearly bill</span>
            <span className="text-zinc-400">— e.g. SOAT; the dashboard tells you how much to save per month</span>
          </label>
          <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
            <span className="mono text-[11px] uppercase tracking-wider text-zinc-600 font-medium">
              status
            </span>
            <Toggle
              value={formData.paid}
              onChange={(v) => setFormData((p) => ({ ...p, paid: v }))}
            />
          </div>
          <div className="flex gap-2 justify-end pt-2 border-t border-zinc-100">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={loading}>
              {loading ? 'saving…' : 'commit'}
              <span className="text-white/60 ml-1">↵</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};