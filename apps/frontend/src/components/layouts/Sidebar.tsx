import React from 'react';
import { Link } from 'react-router-dom';
import { Home, TrendingDown, DollarSign, BarChart3, Settings, LogOut } from 'lucide-react';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const menuItems = [
  { icon: Home, label: 'Dashboard', path: '/' },
  { icon: TrendingDown, label: 'Gastos', path: '/expenses' },
  { icon: DollarSign, label: 'Ingresos', path: '/income' },
  { icon: BarChart3, label: 'Análisis', path: '/analytics' },
  { icon: Settings, label: 'Configuración', path: '/settings' },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = true, onClose }) => {
  return (
    <aside
      className={`${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } lg:translate-x-0 fixed lg:static left-0 top-0 w-64 h-screen bg-gray-900 text-white transition-transform duration-300 z-20 flex flex-col`}
    >
      <div className="p-6 border-b border-gray-800">
        <h2 className="text-xl font-bold">💰 Expense Track</h2>
      </div>

      <nav className="flex-1 p-6 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onClose}
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-800 transition-colors"
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-6 border-t border-gray-800">
        <button className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-800 transition-colors w-full text-left">
          <LogOut size={20} />
          <span>Salir</span>
        </button>
      </div>
    </aside>
  );
};
