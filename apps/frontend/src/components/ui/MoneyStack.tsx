import React from 'react';
import { formatCop, formatUsd } from '../../utils/format';

// Large COP amount with its "COP ≈ US$" equivalent on a small second line,
// for headline totals where the one-line format would wrap.
export const MoneyStack: React.FC<{ amount: number }> = ({ amount }) => (
  <>
    <span className="block">{formatCop(amount)}</span>
    <span className="block mono text-[11px] font-normal text-zinc-500 tabular-nums">
      COP ≈ {formatUsd(amount)}
    </span>
  </>
);
