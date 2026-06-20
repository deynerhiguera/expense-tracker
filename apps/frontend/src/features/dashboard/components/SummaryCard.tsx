import React from 'react';
import { Card } from '../../../components/ui';

interface SummaryCardProps {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  amount: string;
  color: string;
  bgColor: string;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  icon: Icon,
  label,
  amount,
  color,
  bgColor,
}) => {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-600 text-sm">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{amount}</p>
        </div>
        <div className={`${bgColor} p-3 rounded-lg`}>
          <Icon className={`${color}`} size={24} />
        </div>
      </div>
    </Card>
  );
};
