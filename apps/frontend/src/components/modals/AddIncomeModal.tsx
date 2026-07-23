import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Button, Input } from '../ui';
import { useIncomeStore } from '../../stores/incomeStore';
import { formatAmountInput, parseAmountInput } from '../../utils/format';

interface AddIncomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddIncomeModal: React.FC<AddIncomeModalProps> = ({ isOpen, onClose }) => {
  const { addIncome } = useIncomeStore();
  const [formData, setFormData] = useState({
    source: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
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

    if (!formData.source || !formData.amount || !formData.date) {
      setError('All fields are required');
      return;
    }

    setLoading(true);
    try {
      await addIncome({
        source: formData.source,
        amount: parseAmountInput(formData.amount),
        date: formData.date,
      });
      setFormData({
        source: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save income');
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
              new-income.json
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
            label="source"
            placeholder="e.g. Salary"
            name="source"
            value={formData.source}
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
          <Input
            label="date"
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            required
          />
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
