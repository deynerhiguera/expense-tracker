import React from 'react';
import { Card, Button } from '../../../components/ui';
import { TrendingDown, DollarSign, TrendingUp } from 'lucide-react';
import { SummaryCard } from '../components/SummaryCard';
import { ExpensesChart } from '../components/ExpensesChart';
import { RecentExpenses } from '../components/RecentExpenses';

export const Dashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Bienvenido</h2>
          <p className="text-gray-600 mt-1">Aquí está el resumen de tus finanzas</p>
        </div>
        <Button>+ Agregar Gasto</Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SummaryCard
          icon={TrendingDown}
          label="Gastos Este Mes"
          amount="$2,450.00"
          color="text-red-600"
          bgColor="bg-red-50"
        />
        <SummaryCard
          icon={DollarSign}
          label="Ingresos Este Mes"
          amount="$5,000.00"
          color="text-green-600"
          bgColor="bg-green-50"
        />
        <SummaryCard
          icon={TrendingUp}
          label="Balance"
          amount="$2,550.00"
          color="text-blue-600"
          bgColor="bg-blue-50"
        />
      </div>

      {/* Charts and Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Gastos por Categoría</h3>
          <ExpensesChart />
        </Card>
        <Card>
          <h3 className="text-lg font-bold text-gray-900 mb-4">Categorías</h3>
          <div className="space-y-3">
            {['Vivienda', 'Comida', 'Transporte', 'Entretenimiento'].map((cat) => (
              <div key={cat} className="flex items-center justify-between">
                <span className="text-gray-700">{cat}</span>
                <span className="text-sm font-semibold text-gray-900">20%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Expenses */}
      <RecentExpenses />
    </div>
  );
};
