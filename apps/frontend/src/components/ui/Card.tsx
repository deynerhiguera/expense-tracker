import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  noPadding?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  title,
  subtitle,
  actions,
  noPadding = false,
}) => {
  return (
    <div
      className={`bg-white border border-zinc-200 rounded-lg shadow-[0_1px_2px_rgba(0,0,0,0.04)] ${className}`}
    >
      {(title || actions) && (
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-zinc-100">
          <div>
            {title && (
              <h3 className="mono text-sm font-semibold text-zinc-900 tracking-tight">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="mono text-xs text-zinc-500 mt-0.5">{subtitle}</p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </div>
  );
};

interface WindowCardProps {
  children: React.ReactNode;
  className?: string;
  filename?: string;
}

export const WindowCard: React.FC<WindowCardProps> = ({
  children,
  className = '',
  filename,
}) => {
  return (
    <div
      className={`bg-white border border-zinc-200 rounded-lg overflow-hidden ${className}`}
    >
      <div className="flex items-center gap-2 window-chrome px-4 py-2">
        <span className="dot bg-rose-400" />
        <span className="dot bg-amber-400" />
        <span className="dot bg-emerald-400" />
        <span className="mono text-xs text-zinc-500 ml-2 truncate">
          {filename ?? 'untitled'}
        </span>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
};
