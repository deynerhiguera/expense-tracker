import { COP_PER_USD } from '../config/app';

const COP_FORMATTER =new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const PLAIN_FORMATTER = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

// "$ 1.250.000"
export const formatCop = (amount: number): string =>
  COP_FORMATTER.format(amount);

// "US$ 310" — approximate, using the fixed rate from config/app.ts.
export const formatUsd = (copAmount: number): string => {
  const usd = Math.round(copAmount / COP_PER_USD);
  return `${usd < 0 ? '-' : ''}US$ ${PLAIN_FORMATTER.format(Math.abs(usd))}`;
};

const USD_SEPARATOR = ' COP ≈ ';

// "$ 1.250.000 COP ≈ US$ 310"
export const formatCurrency = (amount: number): string =>
  `${formatCop(amount)}${USD_SEPARATOR}${formatUsd(amount)}`;

// Splits a formatCurrency() string into its COP and USD parts, for places
// that show them on separate lines (e.g. the big stat tiles).
export const splitCurrency = (
  value: string,
): { cop: string; usd: string | null } => {
  const i = value.lastIndexOf(USD_SEPARATOR);
  if (i === -1) return { cop: value, usd: null };
  return {
    cop: value.slice(0, i),
    usd: `COP ≈ ${value.slice(i + USD_SEPARATOR.length)}`,
  };
};

export const formatNumber = (amount: number): string =>
  PLAIN_FORMATTER.format(amount);

export const formatDate = (date: string | Date): string =>
  new Date(date).toLocaleDateString('en-US', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

export const formatAmountInput = (raw: string): string => {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return formatNumber(parseInt(digits, 10));
};

export const parseAmountInput = (formatted: string): number => {
  const digits = formatted.replace(/\D/g, '');
  return digits ? parseInt(digits, 10) : 0;
};
