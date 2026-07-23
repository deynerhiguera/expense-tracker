import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'violet' | 'emerald' | 'rose' | 'amber' | 'sky';
  className?: string;
}

const variants = {
  default: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  violet:
    'bg-[color:var(--accent-soft)] text-[color:var(--accent-strong)] border-[color:var(--accent-swatch)]',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  sky: 'bg-sky-50 text-sky-700 border-sky-200',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  className = '',
}) => (
  <span
    className={`mono inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider rounded border ${variants[variant]} ${className}`}
  >
    {children}
  </span>
);

export interface ColumnSpec {
  width?: string;
  align?: 'left' | 'right' | 'center';
  label?: React.ReactNode;
}

interface TableProps {
  children: React.ReactNode;
  columns?: ColumnSpec[];
  className?: string;
}

export const Table: React.FC<TableProps> = ({
  children,
  columns,
  className = '',
}) => {
  return (
    <div className={`w-full overflow-x-auto ${className}`}>
      <table
        className="w-full mono text-sm border-collapse"
        style={{ tableLayout: 'fixed' }}
      >
        {columns && columns.length > 0 && (
          <colgroup>
            {columns.map((c, i) => (
              <col
                key={i}
                style={{ width: c.width ?? 'auto' }}
              />
            ))}
          </colgroup>
        )}
        {children}
      </table>
    </div>
  );
};

interface TableHeaderProps {
  children: React.ReactNode;
}

export const TableHeader: React.FC<TableHeaderProps> = ({ children }) => (
  <thead>
    <tr className="bg-zinc-50 border-b border-zinc-200">{children}</tr>
  </thead>
);

export const Th: React.FC<{
  children?: React.ReactNode;
  className?: string;
  align?: 'left' | 'right' | 'center';
}> = ({ children, className = '', align = 'left' }) => {
  const a =
    align === 'right'
      ? 'text-right'
      : align === 'center'
      ? 'text-center'
      : 'text-left';
  return (
    <th
      className={`mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500 px-2 py-2.5 align-baseline whitespace-nowrap ${a} ${className}`}
    >
      {children}
    </th>
  );
};

export const Td: React.FC<{
  children?: React.ReactNode;
  className?: string;
  align?: 'left' | 'right' | 'center';
  truncate?: boolean;
  nowrap?: boolean;
}> = ({
  children,
  className = '',
  align = 'left',
  truncate = false,
  nowrap = false,
}) => {
  const a =
    align === 'right'
      ? 'text-right'
      : align === 'center'
      ? 'text-center'
      : 'text-left';
  const ws = nowrap || truncate ? 'whitespace-nowrap' : '';
  const tr = truncate ? 'overflow-hidden text-ellipsis' : '';
  return (
    <td
      className={`px-2 py-2.5 text-zinc-800 border-b border-zinc-100 align-middle ${a} ${ws} ${tr} ${className}`}
      title={typeof children === 'string' ? children : undefined}
    >
      {children}
    </td>
  );
};

export const Tr: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = '', onClick }) => (
  <tr
    onClick={onClick}
    className={`hover:bg-zinc-50 transition-colors ${
      onClick ? 'cursor-pointer' : ''
    } ${className}`}
  >
    {children}
  </tr>
);
