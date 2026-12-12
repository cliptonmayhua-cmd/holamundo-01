export type TransactionType = 'income' | 'expense';

export type CurrencyCode = 'PEN' | 'USD' | 'MXN' | 'EUR' | 'COP' | 'ARS' | 'CLP';

export type AppSection = 'overview' | 'ledger' | 'matrix' | 'budgets';

export const FIELD_LIMITS = {
  MAX_ID_LEN: 128,
  MAX_DISPLAY_NAME_LEN: 80,
  MAX_DESCRIPTION_LEN: 120,
  MAX_CATEGORY_LEN: 40,
  MAX_PAYMENT_METHOD_LEN: 40,
  MAX_NOTES_LEN: 300,
  MIN_YEAR: 2000,
  MAX_YEAR: 2100,
  MAX_AMOUNT: 1_000_000_000,
  DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
} as const;

export const CURRENCY_OPTIONS: { code: CurrencyCode; label: string; symbol: string; locale: string }[] = [
  { code: 'PEN', label: 'PEN (S/) — Sol peruano', symbol: 'S/', locale: 'es-PE' },
  { code: 'USD', label: 'USD ($) — Dólar estadounidense', symbol: '$', locale: 'en-US' },
  { code: 'MXN', label: 'MXN ($) — Peso mexicano', symbol: '$', locale: 'es-MX' },
  { code: 'EUR', label: 'EUR (€) — Euro', symbol: '€', locale: 'es-ES' },
  { code: 'COP', label: 'COP ($) — Peso colombiano', symbol: '$', locale: 'es-CO' },
  { code: 'ARS', label: 'ARS ($) — Peso argentino', symbol: '$', locale: 'es-AR' },
  { code: 'CLP', label: 'CLP ($) — Peso chileno', symbol: '$', locale: 'es-CL' },
];

export const INCOME_CATEGORIES = [
  'Salario',
  'Honorarios',
  'Negocio',
  'Inversiones',
  'Bonos',
  'Reembolsos',
  'Otros ingresos',
] as const;

export const EXPENSE_CATEGORIES = [
  'Vivienda',
  'Alimentación',
  'Transporte',
  'Servicios',
  'Salud',
  'Educación',
  'Ocio',
  'Suscripciones',
  'Deudas',
  'Otros egresos',
] as const;

export const PAYMENT_METHODS = [
  'Transferencia',
  'Tarjeta de débito',
  'Tarjeta de crédito',
  'Efectivo',
  'Billetera digital',
] as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  currency: CurrencyCode;
  annualSavingsGoal: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransactionRecord {
  id: string;
  ownerId: string;
  type: TransactionType;
  amount: number;
  description: string;
  category: string;
  date: string; // YYYY-MM-DD
  year: number;
  month: number; // 1..12
  paymentMethod: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  description: string;
  category: string;
  date: string;
  paymentMethod: string;
  notes: string;
}

export interface BudgetRecord {
  id: string;
  ownerId: string;
  year: number;
  category: string;
  monthlyLimit: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MonthlySummary {
  month: number; // 1..12
  name: string;
  shortName: string;
  income: number;
  expense: number;
  net: number;
  cumulativeNet: number;
  savingsRate: number; // percentage
  count: number;
}

export interface CategorySummary {
  category: string;
  total: number;
  percentage: number;
  count: number;
}
