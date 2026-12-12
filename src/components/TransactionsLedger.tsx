import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CurrencyCode, TransactionRecord, TransactionType } from '../types/finance';
import {
  exportTransactionsToCSV,
  formatCurrency,
  formatDateSpanish,
  MONTH_NAMES_ES,
} from '../lib/format';

interface TransactionsLedgerProps {
  year: number;
  transactions: TransactionRecord[];
  currency: CurrencyCode;
  selectedMonth: number | null;
  onSelectMonth: (month: number | null) => void;
  onCreateNew: () => void;
  onEdit: (tx: TransactionRecord) => void;
  onDelete: (tx: TransactionRecord) => Promise<void>;
  onSeedSample: () => Promise<void>;
  isSeeding: boolean;
  isLoading: boolean;
}

export const TransactionsLedger: React.FC<TransactionsLedgerProps> = ({
  year,
  transactions,
  currency,
  selectedMonth,
  onSelectMonth,
  onCreateNew,
  onEdit,
  onDelete,
  onSeedSample,
  isSeeding,
  isLoading,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc'>('date_desc');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      set.add(tx.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (selectedMonth !== null && tx.month !== selectedMonth) return false;
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (q) {
          const hay = `${tx.description} ${tx.category} ${tx.paymentMethod} ${tx.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date_asc') return a.date.localeCompare(b.date);
        if (sortBy === 'amount_desc') return b.amount - a.amount;
        return b.date.localeCompare(a.date);
      });
  }, [transactions, selectedMonth, typeFilter, categoryFilter, searchTerm, sortBy]);

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense, net: income - expense };
  }, [filteredTransactions]);

  const handleDeleteClick = async (tx: TransactionRecord) => {
    setDeletingId(tx.id);
    try {
      await onDelete(tx);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg overflow-hidden">
      {/* Header & Controls */}
      <div className="p-5 border-b border-sky-200 dark:border-slate-800 bg-sky-50/40 dark:bg-slate-900 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Libro de movimientos · {year}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {filteredTransactions.length} {filteredTransactions.length === 1 ? 'registro' : 'registros'} visibles
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-teal-700 dark:text-teal-400">
                +{formatCurrency(filteredTotals.income, currency)}
              </span>
              <span className="mx-1.5" aria-hidden="true">/</span>
              <span className="font-mono tabular-nums text-rose-600 dark:text-rose-400">
                -{formatCurrency(filteredTotals.expense, currency)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => exportTransactionsToCSV(filteredTransactions, year, currency)}
              disabled={filteredTransactions.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-sky-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-700 rounded-md hover:bg-sky-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar CSV</span>
            </button>
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar registro</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-sky-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar descripción, nota o medio..."
              aria-label="Buscar movimientos"
              className="w-full h-10 pl-9 pr-3 text-sm bg-white dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="lg:col-span-3 flex items-center p-1 bg-sky-100/70 dark:bg-slate-800 rounded-md h-10">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'income', label: 'Ingresos' },
                { id: 'expense', label: 'Egresos' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`flex-1 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  typeFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-teal-700 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="lg:col-span-2">
            <select
              value={selectedMonth === null ? 'all' : String(selectedMonth)}
              onChange={(e) =>
                onSelectMonth(e.target.value === 'all' ? null : Number(e.target.value))
              }
              aria-label="Filtrar por mes"
              className="w-full h-10 px-3 text-sm bg-white dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="all">Todo el año</option>
              {MONTH_NAMES_ES.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filtrar por categoría"
              className="w-full h-10 px-3 text-sm bg-white dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="all">Todas las categorías</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-1">
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'date_desc' | 'date_asc' | 'amount_desc')
              }
              aria-label="Ordenar movimientos"
              className="w-full h-10 px-2.5 text-xs font-medium bg-white dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="date_desc">Recientes</option>
              <option value="date_asc">Antiguos</option>
              <option value="amount_desc">Mayor monto</option>
            </select>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="divide-y divide-sky-100 dark:divide-slate-800">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-11 px-5 flex items-center justify-between animate-pulse">
              <div className="h-3.5 w-48 bg-sky-100 dark:bg-slate-800 rounded" />
              <div className="h-3.5 w-24 bg-sky-100 dark:bg-slate-800 rounded" />
            </div>
          ))}
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="py-14 px-6 text-center space-y-4">
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {transactions.length === 0
                ? `Aún no tienes movimientos en ${year}`
                : 'Ningún movimiento coincide con los filtros'}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {transactions.length === 0
                ? 'Registra tu primer ingreso o egreso para comenzar a construir tus gráficos y balance anual.'
                : 'Prueba limpiando la búsqueda o seleccionando otro mes o categoría.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-md transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar primer movimiento</span>
            </button>
            {transactions.length === 0 && (
              <button
                type="button"
                onClick={onSeedSample}
                disabled={isSeeding}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-sky-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-700 hover:bg-sky-50 dark:hover:bg-slate-800 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isSeeding ? 'Cargando ejemplo...' : 'Cargar datos de ejemplo'}</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-sky-200 dark:border-slate-800 bg-sky-50/70 dark:bg-slate-950/60 text-xs text-slate-600 dark:text-slate-400">
                <th className="py-2.5 px-4 text-left font-medium">Fecha</th>
                <th className="py-2.5 px-3 text-left font-medium">Tipo</th>
                <th className="py-2.5 px-4 text-left font-medium">Descripción</th>
                <th className="py-2.5 px-4 text-left font-medium">Categoría</th>
                <th className="py-2.5 px-4 text-left font-medium">Medio</th>
                <th className="py-2.5 px-4 text-right font-medium">Monto</th>
                <th className="py-2.5 px-4 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100 dark:divide-slate-800/70">
              {filteredTransactions.map((tx) => {
                const isIncome = tx.type === 'income';
                return (
                  <tr
                    key={tx.id}
                    className="h-11 hover:bg-sky-50/60 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatDateSpanish(tx.date)}
                    </td>
                    <td className="px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium ${
                          isIncome
                            ? 'text-teal-700 dark:text-teal-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isIncome ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{isIncome ? 'Ingreso' : 'Egreso'}</span>
                      </span>
                    </td>
                    <td className="px-4 text-slate-900 dark:text-slate-100 max-w-[260px]">
                      <div className="font-medium truncate">{tx.description}</div>
                      {tx.notes && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {tx.notes}
                        </div>
                      )}
                    </td>
                    <td className="px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {tx.category}
                    </td>
                    <td className="px-4 text-slate-500 dark:text-slate-400 text-xs whitespace-nowrap">
                      {tx.paymentMethod}
                    </td>
                    <td
                      className={`px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        isIncome
                          ? 'text-teal-700 dark:text-teal-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(tx)}
                          aria-label={`Editar ${tx.description}`}
                          className="p-1.5 text-slate-500 hover:text-teal-700 dark:text-slate-400 dark:hover:text-teal-300 rounded hover:bg-sky-100/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(tx)}
                          disabled={deletingId === tx.id}
                          aria-label={`Eliminar ${tx.description}`}
                          className="p-1.5 text-slate-500 hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-400 rounded hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
