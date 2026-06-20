import React from 'react';
import { Card, Button, Input } from '../../../components/ui';

export const AddExpense: React.FC = () => {
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-900">Agregar Gasto</h2>
      <Card className="max-w-2xl">
        <form className="space-y-4">
          <Input label="Descripción" placeholder="Ej: Arriendo" />
          <Input label="Cantidad" type="number" placeholder="0.00" />
          <Input label="Categoría" placeholder="Selecciona una categoría" />
          <Input label="Fecha" type="date" />
          <div className="flex gap-4">
            <Button type="submit">Guardar Gasto</Button>
            <Button variant="secondary">Cancelar</Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
