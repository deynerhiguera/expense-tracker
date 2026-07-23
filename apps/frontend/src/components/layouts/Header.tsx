import React from 'react';
import { Menu, Cpu, Wifi, BatteryFull, Sun, Moon } from 'lucide-react';
import { usePreferencesStore } from '../../stores/preferencesStore';

interface HeaderProps {
  onMenuClick?: () => void;
  title?: string;
}

export const Header: React.FC<HeaderProps> = ({
  onMenuClick,
  title = '~/expense-tracker',
}) => {
  const darkMode = usePreferencesStore((s) => s.darkMode);
  const toggleDarkMode = usePreferencesStore((s) => s.toggleDarkMode);

  const now = new Date();
  const date = now.toLocaleDateString('en-US', {
    timeZone: 'America/Bogota',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const time = now.toLocaleTimeString('en-US', {
    timeZone: 'America/Bogota',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return (
    <header className="window-chrome sticky top-0 z-10">
      <div className="px-4 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded text-zinc-700 dark:text-zinc-200"
          >
            <Menu size={16} />
          </button>
          <div className="flex items-center gap-1.5 mono text-xs">
            <span className="dot bg-rose-400" />
            <span className="dot bg-amber-400" />
            <span className="dot bg-emerald-400" />
          </div>
          <div className="mono text-xs text-zinc-700 dark:text-zinc-200 truncate flex items-center gap-1.5 ml-1">
            <span className="text-emerald-600 dark:text-emerald-400">$</span>
            <span className="font-semibold">{title}</span>
            <span className="text-zinc-400 dark:text-zinc-500">— zsh</span>
            <span
              className="cursor-blink"
              style={{ color: 'var(--accent)' }}
            />
          </div>
        </div>

        <div className="hidden md:flex items-center gap-4 mono text-[11px] text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-1">
            <Cpu size={11} />
            <span>cpu 12%</span>
          </div>
          <div className="flex items-center gap-1">
            <Wifi size={11} />
            <span>online</span>
          </div>
          <div className="flex items-center gap-1">
            <BatteryFull size={11} />
            <span>100%</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleDarkMode}
            className="mono flex items-center gap-1.5 px-2 py-1 text-[11px] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded transition-colors"
            title={darkMode ? 'switch to light mode' : 'switch to dark mode'}
          >
            {darkMode ? (
              <>
                <Sun size={12} style={{ color: 'var(--accent)' }} />
                <span>light</span>
              </>
            ) : (
              <>
                <Moon size={12} style={{ color: 'var(--accent)' }} />
                <span>dark</span>
              </>
            )}
          </button>
          <div className="mono text-[11px] text-zinc-600 dark:text-zinc-400 tabular-nums hidden sm:block">
            {date} · {time}
          </div>
        </div>
      </div>
    </header>
  );
};
