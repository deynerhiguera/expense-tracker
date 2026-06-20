import React, { useEffect, useState } from 'react';
import { Card, Button } from '../../../components/ui';
import { useIncomeStore } from '../../../stores/incomeStore';
import { AddIncomeModal } from '../../../components/modals/AddIncomeModal';

export const IncomeList: React.FC = () => {
  const [showAddIncomeModal, setShowAddIncomeModal] = useState(false);
  const { incomes, fetchIncomes } = useIncomeStore();

  useEffect(() => {
    fetchIncomes();
  }, [fetchIncomes]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('es-CO');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Ingresos</h2>
          <p className="text-gray-600 mt-1">Gestiona tus ingresos</p>
        </div>
        <Button onClick={() => setShowAddIncomeModal(true)}>+ Agregar Ingreso</Button>
      </div>

      <Card>
        <h3 className="text-lg font-bold text-gray-900 mb-4">Lista de Ingresos</h3>
        {incomes.length === 0 ? (
          <p className="text-gray-500">No hay ingresos registrados</p>
        ) : (
          <div className="space-y-3">
            {incomes.map((income) => (
              <div
                key={income.id || income._id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{income.source}</p>
                  <p className="text-sm text-gray-500">{formatDate(income.date)}</p>
                </div>
                <p className="text-lg font-bold text-green-600">+{formatCurrency(income.amount)}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <AddIncomeModal
        isOpen={showAddIncomeModal}
        onClose={() => setShowAddIncomeModal(false)}
      />
    </div>
  );
};