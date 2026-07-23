import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { Card, Button, Input, CategorySelect } from '../../../components/ui';
import { useExpenseStore } from '../../../stores/expenseStore';
import { formatAmountInput, parseAmountInput } from '../../../utils/format';

const StatusToggle: React.FC<{ value: boolean; onChange: (v: boolean) => void }> = ({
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

export const AddExpense: React.FC = () => {
  const navigate = useNavigate();
  const { addExpense } = useExpenseStore();
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    category: '',
    date: new Date().toISOString().split('T')[0],
    paid: false,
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

  const handleSubmit = async (e: React.FormEvent) => {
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
      });
      setFormData({
        description: '',
        amount: '',
        category: '',
        date: new Date().toISOString().split('T')[0],
        paid: false,
      });
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl">
      <div className="mb-4">
        <span className="pill pill-accent">/expenses/add</span>
        <h1 className="mono text-3xl font-bold text-zinc-900 tracking-tight mt-2">
          $ git commit -m "new expense"
        </h1>
        <p className="text-zinc-500 text-sm mt-1 mono">
          // create a new expense entry
        </p>
      </div>
      <Card title="// new expense" subtitle="all fields required">
        <form onSubmit={handleSubmit} className="space-y-3">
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
            label="date"
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            required
          />
          <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
            <span className="mono text-[11px] uppercase tracking-wider text-zinc-600 font-medium">
              status
            </span>
            <StatusToggle
              value={formData.paid}
              onChange={(v) => setFormData((p) => ({ ...p, paid: v }))}
            />
          </div>
          <div className="flex gap-2 pt-2 border-t border-zinc-100">
            <Button type="submit" variant="primary" size="sm" disabled={loading}>
              {loading ? 'saving…' : 'commit'}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => navigate('/')}>
              cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
