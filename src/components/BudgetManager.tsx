import React, { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import {
  BudgetRecord,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  TransactionRecord,
} from '../types/finance';
import { formatCurrency, MONTH_NAMES_ES } from '../lib/format';

interface BudgetManagerProps {
  year: number;
  currency: CurrencyCode;
  annualSavingsGoal: number;
  onUpdateSavingsGoal: (goal: number) => Promise<void>;
  budgets: BudgetRecord[];
  transactions: TransactionRecord[];
  selectedMonth: number | null;
  onSaveBudget: (category: string, monthlyLimit: number) => Promise<void>;
  onDeleteBudget: (id: string) => Promise<void>;
}

export const BudgetManager: React.FC<BudgetManagerProps> = ({
  year,
  currency,
  annualSavingsGoal,
  onUpdateSavingsGoal,
  budgets,
  transactions,
  selectedMonth,
  onSaveBudget,
  onDeleteBudget,
}) => {
  const [goalDraft, setGoalDraft] = useState(String(annualSavingsGoal));

  useEffect(() => {
    setGoalDraft(String(annualSavingsGoal));
  }, [annualSavingsGoal]);
  const [savingGoal, setSavingGoal] = useState(false);
  const [goalSavedMsg, setGoalSavedMsg] = useState(false);

  const [newCategory, setNewCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [newLimit, setNewLimit] = useState<string>('');
  const [savingBudget, setSavingBudget] = useState(false);

  const referenceMonth = selectedMonth ?? new Date().getMonth() + 1;

  const actualByCategory = useMemo(() => {
    const monthSpend = new Map<string, number>();
    const annualSpend = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      annualSpend.set(tx.category, (annualSpend.get(tx.category) ?? 0) + tx.amount);
      if (tx.month === referenceMonth) {
        monthSpend.set(tx.category, (monthSpend.get(tx.category) ?? 0) + tx.amount);
      }
    }
    return { monthSpend, annualSpend };
  }, [transactions, referenceMonth]);

  const totalNetSavings = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return income - expense;
  }, [transactions]);

  const goalProgress =
    annualSavingsGoal > 0
      ? Math.max(0, Math.min(100, (totalNetSavings / annualSavingsGoal) * 100))
      : 0;

  const handleGoalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(goalDraft);
    if (!Number.isFinite(numeric) || numeric < 0) return;
    setSavingGoal(true);
    try {
      await onUpdateSavingsGoal(numeric);
      setGoalSavedMsg(true);
      setTimeout(() => setGoalSavedMsg(false), 2000);
    } finally {
      setSavingGoal(false);
    }
  };

  const handleBudgetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const limit = Number(newLimit);
    if (!newCategory || !Number.isFinite(limit) || limit <= 0) return;
    setSavingBudget(true);
    try {
      await onSaveBudget(newCategory, limit);
      setNewLimit('');
    } finally {
      setSavingBudget(false);
    }
  };

  const totalBudgetedMonthly = budgets.reduce((sum, b) => sum + b.monthlyLimit, 0);
  const totalSpentInRefMonth = Array.from(actualByCategory.monthSpend.values()).reduce(
    (sum, v) => sum + v,
    0
  );

  return (
    <div className="space-y-6">
      {/* Annual Savings Goal Panel */}
      <section className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-2">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Meta de ahorro anual · {year}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Llevas{' '}
              <span className="font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-400">
                {formatCurrency(totalNetSavings, currency)}
              </span>{' '}
              de ahorro neto acumulado frente a una meta de{' '}
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatCurrency(annualSavingsGoal, currency)}
              </span>{' '}
              ({goalProgress.toFixed(1)}%).
            </p>
            <div className="w-full h-2 bg-sky-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-teal-600 dark:bg-teal-500 rounded-full transition-all"
                style={{ width: `${goalProgress}%` }}
              />
            </div>
          </div>

          <form
            onSubmit={handleGoalSubmit}
            className="lg:col-span-5 flex flex-wrap sm:flex-nowrap items-end gap-3"
          >
            <div className="flex-1 min-w-[160px]">
              <label
                htmlFor="annual-goal-input"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Meta anual ({currency})
              </label>
              <input
                id="annual-goal-input"
                type="number"
                min="0"
                step="0.01"
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-sky-50/50 dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <button
              type="submit"
              disabled={savingGoal}
              className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {goalSavedMsg ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Guardada</span>
                </>
              ) : (
                <span>{savingGoal ? 'Guardando...' : 'Actualizar meta'}</span>
              )}
            </button>
          </form>
        </div>
      </section>

      {/* Monthly Category Budgets */}
      <section className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-sky-200 dark:border-slate-800 bg-sky-50/40 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Límites mensuales por categoría · {MONTH_NAMES_ES[referenceMonth - 1]} {year}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Presupuesto asignado:{' '}
              <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-300">
                {formatCurrency(totalBudgetedMonthly, currency)}
              </span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              Gasto ejecutado en {MONTH_NAMES_ES[referenceMonth - 1]}:{' '}
              <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-300">
                {formatCurrency(totalSpentInRefMonth, currency)}
              </span>
            </p>
          </div>

          <form onSubmit={handleBudgetSubmit} className="flex flex-wrap items-center gap-2.5">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              aria-label="Categoría de presupuesto"
              className="h-10 px-3 text-sm bg-white dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              step="0.01"
              placeholder="Tope mensual"
              value={newLimit}
              onChange={(e) => setNewLimit(e.target.value)}
              aria-label="Monto límite mensual"
              className="w-36 h-10 px-3 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <button
              type="submit"
              disabled={savingBudget || !newLimit}
              className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Definir límite</span>
            </button>
          </form>
        </div>

        {budgets.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No has configurado límites de gasto para {year}. Selecciona una categoría arriba para establecer un tope mensual.
          </div>
        ) : (
          <div className="divide-y divide-sky-100 dark:divide-slate-800/70">
            {budgets
              .slice()
              .sort((a, b) => a.category.localeCompare(b.category, 'es'))
              .map((budget) => {
                const spentMonth = actualByCategory.monthSpend.get(budget.category) ?? 0;
                const spentAnnual = actualByCategory.annualSpend.get(budget.category) ?? 0;
                const pct =
                  budget.monthlyLimit > 0 ? (spentMonth / budget.monthlyLimit) * 100 : 0;

                let statusText = 'Dentro del límite';
                let statusColor = 'text-teal-700 dark:text-teal-400';
                let barColor = 'bg-teal-600 dark:bg-teal-500';
                if (pct >= 100) {
                  statusText = 'Excedido';
                  statusColor = 'text-rose-600 dark:text-rose-400';
                  barColor = 'bg-rose-500 dark:bg-rose-500';
                } else if (pct >= 80) {
                  statusText = 'Cerca del límite';
                  statusColor = 'text-amber-700 dark:text-amber-400';
                  barColor = 'bg-amber-500 dark:bg-amber-500';
                }

                return (
                  <div key={budget.id} className="px-5 sm:px-6 py-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {budget.category}
                        </span>
                        <span className={`text-xs font-medium ${statusColor}`}>
                          {statusText} ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right font-mono text-sm tabular-nums">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {formatCurrency(spentMonth, currency)}
                          </span>
                          <span className="text-slate-400 mx-1">/</span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {formatCurrency(budget.monthlyLimit, currency)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteBudget(budget.id)}
                          aria-label={`Eliminar límite de ${budget.category}`}
                          className="p-1.5 text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 rounded hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="w-full h-1.5 bg-sky-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Acumulado en {year}: {formatCurrency(spentAnnual, currency)} (presupuesto anual ref.:{' '}
                      {formatCurrency(budget.monthlyLimit * 12, currency)})
                    </p>
                  </div>
                );
              })}
          </div>
        )}
      </section>
    </div>
  );
};
