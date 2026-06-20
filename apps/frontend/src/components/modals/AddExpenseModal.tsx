import React, { useState } from 'react';
import { Card, Button, Input } from '../ui';
import { X } from 'lucide-react';
import { useExpenseStore } from '../../stores/expenseStore';
import { useAnalyticsStore } from '../../stores/analyticsStore';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({ isOpen, onClose }) => {
  const { addExpense } = useExpenseStore();
  const { fetchMonthlySummary, fetchExpensesByCategory, fetchExpenses } = useAnalyticsStore();
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    category: '',
    date: new Date().toISOString().split('T')[0],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!formData.description || !formData.amount || !formData.category || !formData.date) {
      setError('Todos los campos son requeridos');
      return;
    }

    setLoading(true);
    try {
      await addExpense({
        description: formData.description,
        amount: parseFloat(formData.amount),
        category: formData.category,
        date: formData.date,
        paid: true,
      });
      const currentDate = new Date().toISOString();
      await Promise.all([
        fetchMonthlySummary(currentDate),
        fetchExpensesByCategory(currentDate),
        fetchExpenses(),
      ]);
      setFormData({
        description: '',
        amount: '',
        category: '',
        date: new Date().toISOString().split('T')[0],
      });
      onClose();
    } catch (err) {
      setError('Error al guardar el gasto');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <Card className="w-full max-w-2xl mx-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Agregar Gasto</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="p-3 bg-red-100 text-red-700 rounded">{error}</div>}
          <Input
            label="Descripción"
            placeholder="Ej: Arriendo"
            name="description"
            value={formData.description}
            onChange={handleChange}
          />
          <Input
            label="Cantidad"
            type="number"
            placeholder="0.00"
            name="amount"
            value={formData.amount}
            onChange={handleChange}
            step="0.01"
          />
          <Input
            label="Categoría"
            placeholder="Selecciona una categoría"
            name="category"
            value={formData.category}
            onChange={handleChange}
          />
          <Input
            label="Fecha"
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
          />
          <div className="flex gap-4 justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Guardando...' : 'Guardar Gasto'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};