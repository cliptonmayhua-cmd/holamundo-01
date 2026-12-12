import React, { useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Car,
  Coins,
  CreditCard,
  FileText,
  GraduationCap,
  HeartPulse,
  Home,
  Receipt,
  Repeat,
  RotateCcw,
  Store,
  Tag,
  Ticket,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import {
  CategorySummary,
  CurrencyCode,
  MonthlySummary,
  TransactionRecord,
  TransactionType,
} from '../types/finance';
import { formatCompactCurrency, formatCurrency } from '../lib/format';

function getCategoryIcon(category: string) {
  switch (category) {
    case 'Vivienda':
      return Home;
    case 'Alimentación':
      return Utensils;
    case 'Transporte':
      return Car;
    case 'Servicios':
      return Zap;
    case 'Salud':
      return HeartPulse;
    case 'Educación':
      return GraduationCap;
    case 'Ocio':
      return Ticket;
    case 'Suscripciones':
      return Repeat;
    case 'Deudas':
      return CreditCard;
    case 'Otros egresos':
      return Receipt;
    case 'Salario':
      return Briefcase;
    case 'Honorarios':
      return FileText;
    case 'Negocio':
      return Store;
    case 'Inversiones':
      return TrendingUp;
    case 'Bonos':
      return Award;
    case 'Reembolsos':
      return RotateCcw;
    case 'Otros ingresos':
      return Coins;
    default:
      return Tag;
  }
}

interface AnnualChartsProps {
  monthlySummaries: MonthlySummary[];
  transactions: TransactionRecord[];
  currency: CurrencyCode;
  annualSavingsGoal: number;
  selectedMonth: number | null;
  onSelectMonth: (month: number | null) => void;
}

export const AnnualCharts: React.FC<AnnualChartsProps> = ({
  monthlySummaries,
  transactions,
  currency,
  annualSavingsGoal,
  selectedMonth,
  onSelectMonth,
}) => {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const [categoryType, setCategoryType] = useState<TransactionType>('expense');

  // Bar Chart Geometry
  const barChartHeight = 250;
  const barChartWidth = 760;
  const padLeft = 58;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 34;
  const plotW = barChartWidth - padLeft - padRight;
  const plotH = barChartHeight - padTop - padBottom;

  const maxMonthlyValue = useMemo(() => {
    const peak = monthlySummaries.reduce(
      (acc, m) => Math.max(acc, m.income, m.expense),
      0
    );
    return peak > 0 ? peak * 1.15 : 1000;
  }, [monthlySummaries]);

  const yTicks = useMemo(() => {
    return [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      ratio,
      value: maxMonthlyValue * ratio,
      y: padTop + plotH - ratio * plotH,
    }));
  }, [maxMonthlyValue, plotH]);

  // Cumulative Flow Line Chart Geometry
  const lineChartWidth = 760;
  const lineChartHeight = 210;
  const linePadLeft = 58;
  const linePadRight = 20;
  const linePadTop = 18;
  const linePadBottom = 30;
  const linePlotW = lineChartWidth - linePadLeft - linePadRight;
  const linePlotH = lineChartHeight - linePadTop - linePadBottom;

  const cumulativeBounds = useMemo(() => {
    let minVal = 0;
    let maxVal = annualSavingsGoal > 0 ? annualSavingsGoal : 0;
    for (const m of monthlySummaries) {
      if (m.cumulativeNet < minVal) minVal = m.cumulativeNet;
      if (m.cumulativeNet > maxVal) maxVal = m.cumulativeNet;
    }
    if (minVal === maxVal) {
      maxVal = minVal + 1000;
    }
    const span = maxVal - minVal;
    return {
      min: minVal - span * 0.08,
      max: maxVal + span * 0.12,
    };
  }, [monthlySummaries, annualSavingsGoal]);

  const mapCumulativeY = (val: number) => {
    const range = cumulativeBounds.max - cumulativeBounds.min || 1;
    const norm = (val - cumulativeBounds.min) / range;
    return linePadTop + linePlotH - norm * linePlotH;
  };

  const cumulativePoints = useMemo(() => {
    return monthlySummaries.map((m, idx) => {
      const x = linePadLeft + (idx / 11) * linePlotW;
      const y = mapCumulativeY(m.cumulativeNet);
      return { x, y, month: m };
    });
  }, [monthlySummaries, linePlotW, cumulativeBounds]);

  const linePath = useMemo(() => {
    if (cumulativePoints.length === 0) return '';
    return cumulativePoints
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }, [cumulativePoints]);

  const zeroY = mapCumulativeY(0);
  const goalY = annualSavingsGoal > 0 ? mapCumulativeY(annualSavingsGoal) : null;

  // Category Breakdown
  const categoryBreakdown: CategorySummary[] = useMemo(() => {
    const filtered = transactions.filter(
      (tx) =>
        tx.type === categoryType &&
        (selectedMonth === null || tx.month === selectedMonth)
    );
    const map = new Map<string, { total: number; count: number }>();
    let grandTotal = 0;
    for (const tx of filtered) {
      grandTotal += tx.amount;
      const prev = map.get(tx.category) ?? { total: 0, count: 0 };
      map.set(tx.category, { total: prev.total + tx.amount, count: prev.count + 1 });
    }
    return Array.from(map.entries())
      .map(([category, data]) => ({
        category,
        total: data.total,
        count: data.count,
        percentage: grandTotal > 0 ? (data.total / grandTotal) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [transactions, categoryType, selectedMonth]);

  const activeHoverSummary =
    hoveredMonth !== null
      ? monthlySummaries.find((m) => m.month === hoveredMonth) ?? null
      : null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left 8 cols: Monthly Bars + Cumulative Line */}
      <div className="xl:col-span-8 space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Ingresos vs. Egresos por mes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Haz clic en cualquier mes para filtrar las categorías y el libro de movimientos
              </p>
            </div>
            <div className="flex items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span className="w-3 h-3 rounded-xs bg-teal-600 inline-block" aria-hidden="true" />
                Ingresos
              </span>
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span className="w-3 h-3 rounded-xs bg-rose-500 inline-block" aria-hidden="true" />
                Egresos
              </span>
              {selectedMonth !== null && (
                <button
                  type="button"
                  onClick={() => onSelectMonth(null)}
                  className="text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap cursor-pointer"
                >
                  Ver todo el año
                </button>
              )}
            </div>
          </div>

          {/* Interactive Hover Readout Bar */}
          <div className="min-h-8 mb-3 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-sky-50/70 dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded text-xs">
            {activeHoverSummary ? (
              <>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {activeHoverSummary.name}
                </span>
                <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                  <span className="text-teal-700 dark:text-teal-400">
                    Ingresos: {formatCurrency(activeHoverSummary.income, currency)}
                  </span>
                  <span className="text-rose-600 dark:text-rose-400">
                    Egresos: {formatCurrency(activeHoverSummary.expense, currency)}
                  </span>
                  <span
                    className={`font-semibold ${
                      activeHoverSummary.net >= 0
                        ? 'text-sky-700 dark:text-sky-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    Balance: {activeHoverSummary.net >= 0 ? '+' : ''}
                    {formatCurrency(activeHoverSummary.net, currency)}
                  </span>
                </div>
              </>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">
                Pasa el cursor sobre un mes para inspeccionar su balance exacto
              </span>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${barChartWidth} ${barChartHeight}`}
              className="w-full min-w-[540px] h-auto select-none"
              role="img"
              aria-label="Gráfico comparativo de ingresos y egresos de enero a diciembre"
            >
              {/* Y Axis Grid */}
              {yTicks.map((tick) => (
                <g key={tick.ratio}>
                  <line
                    x1={padLeft}
                    y1={tick.y}
                    x2={barChartWidth - padRight}
                    y2={tick.y}
                    stroke="currentColor"
                    className="text-sky-100 dark:text-slate-800"
                    strokeDasharray={tick.ratio === 0 ? undefined : '3 3'}
                    strokeWidth={1}
                  />
                  <text
                    x={padLeft - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
                  >
                    {formatCompactCurrency(tick.value, currency)}
                  </text>
                </g>
              ))}

              {/* Bars for 12 Months */}
              {monthlySummaries.map((m, idx) => {
                const slotW = plotW / 12;
                const slotX = padLeft + idx * slotW;
                const barW = Math.min(18, slotW * 0.3);
                const gap = 4;
                const center = slotX + slotW / 2;

                const incomeH = (m.income / maxMonthlyValue) * plotH;
                const expenseH = (m.expense / maxMonthlyValue) * plotH;
                const incomeY = padTop + plotH - incomeH;
                const expenseY = padTop + plotH - expenseH;

                const isSelected = selectedMonth === m.month;
                const isHovered = hoveredMonth === m.month;

                return (
                  <g
                    key={m.month}
                    onMouseEnter={() => setHoveredMonth(m.month)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    onClick={() => onSelectMonth(isSelected ? null : m.month)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={slotX + 2}
                      y={padTop}
                      width={slotW - 4}
                      height={plotH + 22}
                      rx={4}
                      className={
                        isSelected
                          ? 'fill-teal-500/10 stroke-teal-600/40'
                          : isHovered
                          ? 'fill-sky-100/80 dark:fill-slate-800/50'
                          : 'fill-transparent'
                      }
                    />
                    <rect
                      x={center - barW - gap / 2}
                      y={incomeY}
                      width={barW}
                      height={Math.max(incomeH, m.income > 0 ? 2 : 0)}
                      rx={2}
                      className="fill-teal-600 dark:fill-teal-500 transition-opacity"
                      opacity={selectedMonth !== null && !isSelected ? 0.45 : 1}
                    />
                    <rect
                      x={center + gap / 2}
                      y={expenseY}
                      width={barW}
                      height={Math.max(expenseH, m.expense > 0 ? 2 : 0)}
                      rx={2}
                      className="fill-rose-500 dark:fill-rose-500 transition-opacity"
                      opacity={selectedMonth !== null && !isSelected ? 0.45 : 1}
                    />
                    <text
                      x={center}
                      y={barChartHeight - 12}
                      textAnchor="middle"
                      className={`text-[11px] font-medium ${
                        isSelected
                          ? 'fill-teal-700 dark:fill-teal-400 font-semibold'
                          : 'fill-slate-600 dark:fill-slate-400'
                      }`}
                    >
                      {m.shortName}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Cumulative Cash Flow Line Chart */}
        <section className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Balance neto acumulado en el año
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Progresión de ahorro neto de enero a diciembre frente a tu meta anual
              </p>
            </div>
            {annualSavingsGoal > 0 && (
              <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                Meta anual: {formatCurrency(annualSavingsGoal, currency)}
              </span>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${lineChartWidth} ${lineChartHeight}`}
              className="w-full min-w-[540px] h-auto select-none"
              role="img"
              aria-label="Línea de balance neto acumulado de enero a diciembre"
            >
              {/* Zero line */}
              <line
                x1={linePadLeft}
                y1={zeroY}
                x2={lineChartWidth - linePadRight}
                y2={zeroY}
                stroke="currentColor"
                className="text-sky-200 dark:text-slate-700"
                strokeWidth={1}
              />
              <text
                x={linePadLeft - 8}
                y={zeroY + 4}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {formatCompactCurrency(0, currency)}
              </text>

              {/* Annual savings goal line */}
              {goalY !== null && goalY >= linePadTop && goalY <= linePadTop + linePlotH && (
                <g>
                  <line
                    x1={linePadLeft}
                    y1={goalY}
                    x2={lineChartWidth - linePadRight}
                    y2={goalY}
                    stroke="currentColor"
                    className="text-teal-600 dark:text-teal-400"
                    strokeDasharray="5 4"
                    strokeWidth={1.25}
                  />
                  <text
                    x={linePadLeft - 8}
                    y={goalY + 4}
                    textAnchor="end"
                    className="fill-teal-700 dark:fill-teal-400 text-[10px] font-mono tabular-nums"
                  >
                    {formatCompactCurrency(annualSavingsGoal, currency)}
                  </text>
                </g>
              )}

              {/* Path */}
              <path
                d={linePath}
                fill="none"
                stroke="currentColor"
                className="text-sky-500 dark:text-sky-400"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Points & Labels */}
              {cumulativePoints.map((pt) => {
                const isSelected = selectedMonth === pt.month.month;
                return (
                  <g
                    key={pt.month.month}
                    className="cursor-pointer"
                    onClick={() =>
                      onSelectMonth(isSelected ? null : pt.month.month)
                    }
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 5 : 3.75}
                      className={
                        pt.month.cumulativeNet >= 0
                          ? 'fill-teal-600 dark:fill-teal-400 stroke-white dark:stroke-slate-900'
                          : 'fill-rose-600 dark:fill-rose-400 stroke-white dark:stroke-slate-900'
                      }
                      strokeWidth={1.5}
                    />
                    <text
                      x={pt.x}
                      y={lineChartHeight - 8}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium"
                    >
                      {pt.month.shortName}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>
      </div>

      {/* Right 4 cols: Category Distribution */}
      <section className="xl:col-span-4 bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg p-5 sm:p-6 flex flex-col">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Por categoría
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {selectedMonth !== null
                ? monthlySummaries[selectedMonth - 1]?.name
                : 'Acumulado anual'}
            </p>
          </div>

          <div className="flex items-center p-0.5 bg-sky-50 dark:bg-slate-800 border border-sky-200/70 dark:border-slate-700 rounded-md">
            <button
              type="button"
              onClick={() => setCategoryType('expense')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                categoryType === 'expense'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-teal-700 dark:hover:text-slate-200'
              }`}
            >
              Egresos
            </button>
            <button
              type="button"
              onClick={() => setCategoryType('income')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                categoryType === 'income'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Ingresos
            </button>
          </div>
        </div>

        {categoryBreakdown.length === 0 ? (
          <div className="flex-1 flex items-center justify-center py-12 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No hay {categoryType === 'expense' ? 'egresos' : 'ingresos'} registrados en este periodo.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-sky-100 dark:divide-slate-800/70">
            {categoryBreakdown.map((item) => {
              const Icon = getCategoryIcon(item.category);
              return (
                <div key={item.category} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-md shrink-0 border ${
                          categoryType === 'expense'
                            ? 'bg-sky-50 dark:bg-slate-800 text-sky-600 dark:text-sky-400 border-sky-200/80 dark:border-slate-700'
                            : 'bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 border-teal-200/80 dark:border-teal-800'
                        }`}
                        aria-hidden="true"
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 truncate">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {item.category}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                          {item.count} {item.count === 1 ? 'mov.' : 'movs.'}
                        </span>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {formatCurrency(item.total, currency)}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                        {item.percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-sky-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        categoryType === 'expense'
                          ? 'bg-rose-500 dark:bg-rose-500'
                          : 'bg-teal-600 dark:bg-teal-500'
                      }`}
                      style={{ width: `${Math.max(item.percentage, 2)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
