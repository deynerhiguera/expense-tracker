const COP_FORMATTER = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const PLAIN_FORMATTER = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export const formatCurrency = (amount: number): string =>
  COP_FORMATTER.format(amount);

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
