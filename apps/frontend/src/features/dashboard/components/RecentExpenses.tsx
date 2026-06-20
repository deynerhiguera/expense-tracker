import React from 'react';
import { Card } from '../../../components/ui';
import { type Expense } from '../../../services/expensesService';

interface RecentExpensesProps {
  expenses?: Expense[];
}

const defaultExpenses: Expense[] = [
  { id: '1', description: 'Arriendo', category: 'Vivienda', amount: 1200, date: '2026-06-20', paid: true, createdAt: '2026-06-20', updatedAt: '2026-06-20' },
  { id: '2', description: 'Compras supermercado', category: 'Comida', amount: 150, date: '2026-06-19', paid: true, createdAt: '2026-06-19', updatedAt: '2026-06-19' },
  { id: '3', description: 'Gasolina', category: 'Transporte', amount: 80, date: '2026-06-18', paid: true, createdAt: '2026-06-18', updatedAt: '2026-06-18' },
  { id: '4', description: 'Cine', category: 'Entretenimiento', amount: 40, date: '2026-06-17', paid: true, createdAt: '2026-06-17', updatedAt: '2026-06-17' },
  { id: '5', description: 'Servicios (luz, agua)', category: 'Vivienda', amount: 200, date: '2026-06-16', paid: true, createdAt: '2026-06-16', updatedAt: '2026-06-16' },
];

export const RecentExpenses: React.FC<RecentExpensesProps> = ({ expenses = defaultExpenses }) => {
  const displayExpenses = expenses.length > 0 ? expenses : defaultExpenses;

  return (
    <Card>
      <h3 className="text-lg font-bold text-gray-900 mb-4">Gastos Recientes</h3>
      <div className="space-y-3">
        {displayExpenses.map((expense) => (
          <div key={expense.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex-1">
              <p className="font-medium text-gray-900">{expense.description}</p>
              <p className="text-sm text-gray-600">{expense.category}</p>
            </div>
            <div className="text-right">
              <p className="font-bold text-gray-900">-${expense.amount}</p>
              <p className="text-xs text-gray-500">{new Date(expense.date).toLocaleDateString('es-CO')}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
