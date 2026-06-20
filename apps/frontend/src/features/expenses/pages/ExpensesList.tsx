import React from 'react';
import { Card, Button } from '../../../components/ui';
import { Link } from 'react-router-dom';

export const ExpensesList: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold text-gray-900">Mis Gastos</h2>
        <Link to="/expenses/add">
          <Button>+ Nuevo Gasto</Button>
        </Link>
      </div>
      <Card>
        <p className="text-gray-600">Tabla de gastos aquí (conectada al backend)</p>
      </Card>
    </div>
  );
};
