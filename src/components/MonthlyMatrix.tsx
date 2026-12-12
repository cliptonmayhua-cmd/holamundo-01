import React from 'react';
import { Plus } from 'lucide-react';
import { CurrencyCode, MonthlySummary } from '../types/finance';
import { formatCurrency } from '../lib/format';

interface MonthlyMatrixProps {
  year: number;
  monthlySummaries: MonthlySummary[];
  currency: CurrencyCode;
  selectedMonth: number | null;
  onSelectMonth: (month: number | null) => void;
  onQuickAddInMonth: (month: number) => void;
}

export const MonthlyMatrix: React.FC<MonthlyMatrixProps> = ({
  year,
  monthlySummaries,
  currency,
  selectedMonth,
  onSelectMonth,
  onQuickAddInMonth,
}) => {
  const totalIncome = monthlySummaries.reduce((sum, m) => sum + m.income, 0);
  const totalExpense = monthlySummaries.reduce((sum, m) => sum + m.expense, 0);
  const totalNet = totalIncome - totalExpense;
  const totalCount = monthlySummaries.reduce((sum, m) => sum + m.count, 0);
  const totalSavingsRate = totalIncome > 0 ? (totalNet / totalIncome) * 100 : 0;

  return (
    <section className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-sky-200 dark:border-slate-800 bg-sky-50/40 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Matriz mensual consolidada · {year}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Desglose completo de enero a diciembre con balance acumulado y tasa de ahorro
          </p>
        </div>
        {selectedMonth !== null && (
          <button
            type="button"
            onClick={() => onSelectMonth(null)}
            className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
          >
            Quitar filtro de mes
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-sky-200 dark:border-slate-800 bg-sky-50/80 dark:bg-slate-950/60 text-xs text-slate-600 dark:text-slate-400">
              <th className="py-2.5 px-4 text-left font-medium">Mes</th>
              <th className="py-2.5 px-3 text-right font-medium">Movimientos</th>
              <th className="py-2.5 px-4 text-right font-medium">Ingresos</th>
              <th className="py-2.5 px-4 text-right font-medium">Egresos</th>
              <th className="py-2.5 px-4 text-right font-medium">Balance del mes</th>
              <th className="py-2.5 px-4 text-right font-medium">Balance acumulado</th>
              <th className="py-2.5 px-4 text-right font-medium">Tasa ahorro</th>
              <th className="py-2.5 px-4 text-right font-medium">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-100 dark:divide-slate-800/70">
            {monthlySummaries.map((row) => {
              const isSelected = selectedMonth === row.month;
              return (
                <tr
                  key={row.month}
                  onClick={() => onSelectMonth(isSelected ? null : row.month)}
                  className={`h-11 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-teal-50/70 dark:bg-teal-950/30'
                      : 'hover:bg-sky-50/60 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <td className="px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {row.name}
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {row.count}
                  </td>
                  <td className="px-4 text-right font-mono tabular-nums text-teal-700 dark:text-teal-400 whitespace-nowrap">
                    {formatCurrency(row.income, currency)}
                  </td>
                  <td className="px-4 text-right font-mono tabular-nums text-rose-600 dark:text-rose-400 whitespace-nowrap">
                    {formatCurrency(row.expense, currency)}
                  </td>
                  <td
                    className={`px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                      row.net >= 0
                        ? 'text-sky-700 dark:text-sky-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {row.net >= 0 ? '+' : ''}
                    {formatCurrency(row.net, currency)}
                  </td>
                  <td
                    className={`px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                      row.cumulativeNet >= 0
                        ? 'text-slate-700 dark:text-slate-300'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {row.cumulativeNet >= 0 ? '+' : ''}
                    {formatCurrency(row.cumulativeNet, currency)}
                  </td>
                  <td className="px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {row.income > 0 ? `${row.savingsRate.toFixed(1)}%` : '—'}
                  </td>
                  <td className="px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onQuickAddInMonth(row.month);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-sky-100/80 dark:hover:bg-slate-800 rounded transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Registrar</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-sky-200 dark:border-slate-800 bg-sky-50/80 dark:bg-slate-950 font-semibold h-12">
              <td className="px-4 text-slate-900 dark:text-slate-100">Total anual {year}</td>
              <td className="px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {totalCount}
              </td>
              <td className="px-4 text-right font-mono tabular-nums text-teal-700 dark:text-teal-400 whitespace-nowrap">
                {formatCurrency(totalIncome, currency)}
              </td>
              <td className="px-4 text-right font-mono tabular-nums text-rose-600 dark:text-rose-400 whitespace-nowrap">
                {formatCurrency(totalExpense, currency)}
              </td>
              <td
                className={`px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                  totalNet >= 0
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {totalNet >= 0 ? '+' : ''}
                {formatCurrency(totalNet, currency)}
              </td>
              <td className="px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                —
              </td>
              <td className="px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {totalIncome > 0 ? `${totalSavingsRate.toFixed(1)}%` : '—'}
              </td>
              <td className="px-4" />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
};
