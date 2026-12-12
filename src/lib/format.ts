import { CURRENCY_OPTIONS, CurrencyCode, TransactionRecord } from '../types/finance';

export const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

export const MONTH_SHORT_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const config = CURRENCY_OPTIONS.find((item) => item.code === currency) ?? CURRENCY_OPTIONS[0];
  try {
    return new Intl.NumberFormat(config.locale, {
      style: 'currency',
      currency: config.code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${config.symbol} ${amount.toFixed(2)}`;
  }
}

export function formatCompactCurrency(amount: number, currency: CurrencyCode): string {
  const config = CURRENCY_OPTIONS.find((item) => item.code === currency) ?? CURRENCY_OPTIONS[0];
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}${config.symbol}${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${config.symbol}${(abs / 1_000).toFixed(1)}k`;
  }
  return `${sign}${config.symbol}${abs.toFixed(0)}`;
}

export function formatDateSpanish(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthName = MONTH_SHORT_ES[monthIdx] ?? parts[1];
  return `${String(day).padStart(2, '0')} ${monthName} ${year}`;
}

export function exportTransactionsToCSV(
  transactions: TransactionRecord[],
  year: number,
  currency: CurrencyCode
): void {
  const headers = [
    'Fecha',
    'Tipo',
    'Categoría',
    'Descripción',
    `Monto (${currency})`,
    'Medio de pago',
    'Notas',
  ];

  const escapeCell = (value: string | number): string => {
    const str = String(value ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) => [
    tx.date,
    tx.type === 'income' ? 'Ingreso' : 'Egreso',
    tx.category,
    tx.description,
    tx.type === 'income' ? tx.amount.toFixed(2) : (-tx.amount).toFixed(2),
    tx.paymentMethod,
    tx.notes,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `flujo-anual-${year}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
