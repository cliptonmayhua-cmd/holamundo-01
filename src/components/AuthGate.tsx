import React from 'react';
import { ArrowRight, CalendarRange, FileSpreadsheet, ShieldCheck, Wallet } from 'lucide-react';

interface AuthGateProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  authError: string | null;
}

const PREVIEW_MONTHS = [
  { mes: 'Enero', ingreso: '4,200.00', egreso: '2,180.00', neto: '+2,020.00' },
  { mes: 'Febrero', ingreso: '4,200.00', egreso: '2,410.00', neto: '+1,790.00' },
  { mes: 'Marzo', ingreso: '5,150.00', egreso: '2,320.00', neto: '+2,830.00' },
  { mes: 'Abril', ingreso: '4,200.00', egreso: '2,590.00', neto: '+1,610.00' },
];

export const AuthGate: React.FC<AuthGateProps> = ({ onSignIn, isSigningIn, authError }) => {
  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-16">
      <section id="resumen" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
          <div className="space-y-5">
            <p className="text-sm font-medium text-sky-600 dark:text-sky-400">
              Control financiero anual · Ene – Dic
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.15] text-balance">
              Ordena tus ingresos y egresos de todo el año en un solo libro contable.
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              Registra cada movimiento por fecha, categoría y medio de pago. Visualiza la evolución de tus 12 meses, compara tus gastos contra límites mensuales y exporta tu historial en CSV cuando lo necesites.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <span>{isSigningIn ? 'Conectando...' : 'Continuar con Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Sincronización privada en la nube por cuenta
              </span>
            </div>

            {authError && (
              <p className="text-sm text-red-700 dark:text-red-400" role="alert">
                {authError}
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 bg-sky-50/60 dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg p-6 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between border-b border-sky-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Vista previa de matriz anual
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Flujo mensual consolidado · Cifras de referencia
              </p>
            </div>
            <span className="font-mono text-xs font-medium text-sky-700 dark:text-sky-400 tabular-nums">
              2026
            </span>
          </div>

          <div className="overflow-x-auto bg-white dark:bg-slate-950/60 border border-sky-100 dark:border-slate-800 rounded-md px-3 py-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-sky-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2 text-left font-medium">Mes</th>
                  <th className="py-2 text-right font-medium">Ingresos</th>
                  <th className="py-2 text-right font-medium">Egresos</th>
                  <th className="py-2 text-right font-medium">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100/80 dark:divide-slate-800/70">
                {PREVIEW_MONTHS.map((row) => (
                  <tr key={row.mes} className="h-10">
                    <td className="py-2 font-medium text-slate-800 dark:text-slate-200">
                      {row.mes}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums text-teal-700 dark:text-teal-400">
                      {row.ingreso}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums text-rose-600 dark:text-rose-400">
                      {row.egreso}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {row.neto}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-sky-200 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Ingresos Q1–Q2</p>
              <p className="font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                17,750.00
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Egresos Q1–Q2</p>
              <p className="font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                9,500.00
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Ahorro neto</p>
              <p className="font-mono text-base font-semibold tabular-nums text-teal-700 dark:text-teal-400">
                +8,250.00
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 border-t border-sky-200 dark:border-slate-800 pt-10">
        <div id="matriz" className="space-y-2">
          <CalendarRange className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Visión de 12 meses
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Compara ingresos, egresos y saldo acumulado de enero a diciembre sin hojas sueltas.
          </p>
        </div>

        <div id="presupuesto" className="space-y-2">
          <Wallet className="w-5 h-5 text-teal-600 dark:text-teal-400" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Límites por categoría
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Define topes mensuales para vivienda, alimentación o servicios y detecta excesos a tiempo.
          </p>
        </div>

        <div id="exportacion" className="space-y-2">
          <FileSpreadsheet className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Exportación directa a CSV
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Descarga tu libro anual o un mes filtrado en formato compatible con Excel y Google Sheets.
          </p>
        </div>

        <div className="space-y-2">
          <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Respaldo privado
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Cada registro queda protegido y vinculado únicamente a tu cuenta personal.
          </p>
        </div>
      </section>
    </main>
  );
};
