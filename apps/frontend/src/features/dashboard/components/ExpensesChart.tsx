import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

const COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

interface ExpensesChartProps {
  data?: Array<{ _id: string; amount: number; count: number }>;
}

export const ExpensesChart: React.FC<ExpensesChartProps> = ({ data = [] }) => {
  const chartData = data.length > 0
    ? data.map(item => ({ name: item._id, value: item.amount }))
    : [
        { name: 'Vivienda', value: 1200 },
        { name: 'Comida', value: 400 },
        { name: 'Transporte', value: 300 },
        { name: 'Entretenimiento', value: 200 },
      ];

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ name, value }) => `${name}: $${value}`}
          outerRadius={100}
          fill="#8884d8"
          dataKey="value"
        >
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
};
