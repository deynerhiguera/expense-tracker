import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  TrendingDown,
  DollarSign,
  CreditCard,
  BarChart3,
  Settings,
  LogOut,
  Terminal,
  GitBranch,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { usePreferencesStore } from '../../stores/preferencesStore';
import { PROFILE } from '../../config/app';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const menuItems = [
  { icon: Home, label: 'dashboard.tsx', path: '/', lang: 'tsx' },
  { icon: TrendingDown, label: 'expenses.tsx', path: '/expenses', lang: 'tsx' },
  { icon: DollarSign, label: 'income.tsx', path: '/income', lang: 'tsx' },
  { icon: CreditCard, label: 'debts.tsx', path: '/debts', lang: 'tsx' },
  { icon: BarChart3, label: 'analytics.tsx', path: '/analytics', lang: 'tsx' },
  { icon: Settings, label: 'settings.json', path: '/settings', lang: 'json' },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = true, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const displayName = usePreferencesStore((s) => s.displayName);
  const shortName =
    displayName && displayName !== 'test-user'
      ? displayName
      : user?.email?.split('@')[0] ?? '—';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside
      className={`${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } lg:translate-x-0 fixed lg:static left-0 top-0 w-64 h-screen bg-white border-r border-zinc-200 transition-transform duration-300 z-20 flex flex-col`}
    >
      <div className="p-4 border-b border-zinc-200">
        <div className="flex items-center gap-2">
          <div className="bg-zinc-900 text-[color:var(--accent-swatch)] mono text-sm font-semibold px-2 py-1 rounded transition-colors">
            ~/expense-tracker
          </div>
        </div>
        <div className="mono text-[10px] text-zinc-500 mt-2 flex items-center gap-1.5 min-w-0">
          <span className="dot bg-emerald-500" />
          <span>main</span>
          <span className="text-zinc-300">·</span>
          <span className="truncate" title={user?.email}>
            {shortName}
          </span>
        </div>
      </div>

      <div className="px-3 py-2">
        <div className="mono text-[10px] uppercase tracking-wider text-zinc-400 px-2 py-1 flex items-center gap-1.5">
          <Terminal size={11} />
          explorer
        </div>
      </div>

      <nav className="flex-1 px-2 overflow-y-auto">
        <ul className="space-y-0.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path);
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  onClick={onClose}
                  className={`group flex items-center gap-2 px-2 py-1.5 rounded text-sm transition-colors mono ${
                    active
                      ? 'bg-[color:var(--accent-soft)] text-[color:var(--accent-strong)] font-medium'
                      : 'text-zinc-600 hover:bg-[color:var(--accent-soft)] hover:text-[color:var(--accent-strong)]'
                  }`}
                >
                  <span
                    className={`mono text-xs ${
                      active
                        ? 'text-[color:var(--accent)]'
                        : 'text-zinc-400 group-hover:text-[color:var(--accent)]'
                    }`}
                  >
                    {active ? '▾' : '▸'}
                  </span>
                  <Icon
                    size={13}
                    className={`shrink-0 transition-colors ${
                      active
                        ? 'text-[color:var(--accent-strong)]'
                        : 'text-zinc-400 group-hover:text-[color:var(--accent)]'
                    }`}
                  />
                  <span className="truncate flex-1">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 mono text-[10px] uppercase tracking-wider text-zinc-400 px-2 py-1">
          stats
        </div>
        <ul className="space-y-1 px-2 pb-4">
          <li className="flex items-center justify-between text-[11px] mono">
            <span className="text-zinc-500">commits</span>
            <span className="text-zinc-900 font-medium">142</span>
          </li>
          <li className="flex items-center justify-between text-[11px] mono">
            <span className="text-zinc-500">coverage</span>
            <span className="text-emerald-600 font-medium">84%</span>
          </li>
          <li className="flex items-center justify-between text-[11px] mono">
            <span className="text-zinc-500">uptime</span>
            <span className="text-zinc-900 font-medium">99.9%</span>
          </li>
        </ul>
      </nav>

      <div className="border-t border-zinc-200 p-3">
        <a
          href={`https://${PROFILE.github}`}
          target="_blank"
          rel="noreferrer"
          className="mono text-[11px] text-zinc-500 hover:text-zinc-900 flex items-center gap-1.5 px-2 py-1"
        >
          <GitBranch size={11} />
          <span>{PROFILE.github}</span>
        </a>
        <button
          onClick={handleLogout}
          className="mono text-sm text-zinc-600 dark:text-zinc-300 hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-2 px-2 py-1.5 rounded hover:bg-zinc-50 dark:hover:bg-zinc-800 w-full text-left mt-1 transition-colors"
        >
          <LogOut size={13} />
          <span>logout</span>
        </button>
      </div>
    </aside>
  );
};
