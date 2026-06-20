import React, { useEffect, useState } from 'react';
import { Card, Button } from '../../../components/ui';
import { TrendingDown, DollarSign, TrendingUp } from 'lucide-react';
import { useAnalyticsStore } from '../../../stores/analyticsStore';
import { useExpenseStore } from '../../../stores/expenseStore';
import { SummaryCard } from '../components/SummaryCard';
import { ExpensesChart } from '../components/ExpensesChart';
import { RecentExpenses } from '../components/RecentExpenses';
import { AddExpenseModal } from '../../../components/modals/AddExpenseModal';

export const Dashboard: React.FC = () => {
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const { summary, categoriesData, fetchMonthlySummary, fetchExpensesByCategory } = useAnalyticsStore();
  const { expenses, fetchExpenses } = useExpenseStore();

  useEffect(() => {
    const currentDate = new Date().toISOString();
    fetchMonthlySummary(currentDate);
    fetchExpensesByCategory(currentDate);
    fetchExpenses();
  }, [fetchMonthlySummary, fetchExpensesByCategory, fetchExpenses]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Bienvenido</h2>
          <p className="text-gray-600 mt-1">Aquí está el resumen de tus finanzas</p>
        </div>
        <Button onClick={() => setShowAddExpenseModal(true)}>+ Agregar Gasto</Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SummaryCard
          icon={TrendingDown}
          label="Gastos Este Mes"
          amount={formatCurrency(summary?.expenses || 0)}
          color="text-red-600"
          bgColor="bg-red-50"
        />
        <SummaryCard
          icon={DollarSign}
          label="Ingresos Este Mes"
          amount={formatCurrency(summary?.income || 0)}
          color="text-green-600"
          bgColor="bg-green-50"
        />
        <SummaryCard
          icon={TrendingUp}
          label="Balance"
          amount={formatCurrency(summary?.balance || 0)}
          color="text-blue-600"
          bgColor="bg-blue-50"
        />
      </div>

      {/* Charts and Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Gastos por Categoría</h3>
          <ExpensesChart data={categoriesData} />
        </Card>
        <Card>
          <h3 className="text-lg font-bold text-gray-900 mb-4">Top Categorías</h3>
          <div className="space-y-3">
            {categoriesData.slice(0, 4).map((cat) => (
              <div key={cat._id} className="flex items-center justify-between">
                <span className="text-gray-700">{cat._id}</span>
                <span className="text-sm font-semibold text-gray-900">
                  {formatCurrency(cat.amount)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Expenses */}
      <RecentExpenses expenses={expenses.slice(0, 10)} />

      {/* Add Expense Modal */}
      <AddExpenseModal
        isOpen={showAddExpenseModal}
        onClose={() => setShowAddExpenseModal(false)}
      />
    </div>
  );
};
