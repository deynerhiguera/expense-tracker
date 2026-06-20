import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Button, Input } from '../../../components/ui';
import { useExpenseStore } from '../../../stores/expenseStore';
import { useAnalyticsStore } from '../../../stores/analyticsStore';

export const AddExpense: React.FC = () => {
  const navigate = useNavigate();
  const { addExpense } = useExpenseStore();
  const analyticsStore = useAnalyticsStore();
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

  const handleSubmit = async (e: React.FormEvent) => {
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
        analyticsStore.fetchMonthlySummary(currentDate),
        analyticsStore.fetchExpensesByCategory(currentDate),
      ]);
      setFormData({
        description: '',
        amount: '',
        category: '',
        date: new Date().toISOString().split('T')[0],
      });
      navigate('/');
    } catch (err) {
      setError('Error al guardar el gasto');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-900">Agregar Gasto</h2>
      <Card className="max-w-2xl">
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
          <div className="flex gap-4">
            <Button type="submit" disabled={loading}>
              {loading ? 'Guardando...' : 'Guardar Gasto'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/')}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
