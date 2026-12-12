import React, { useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';
import { AppSection } from '../types/finance';

interface TopBarProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  isAuthenticated: boolean;
  onPrimaryAction: () => void;
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'overview', label: 'Resumen anual' },
  { id: 'ledger', label: 'Movimientos' },
  { id: 'matrix', label: 'Matriz 12 meses' },
  { id: 'budgets', label: 'Presupuesto' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onSelectSection,
  isAuthenticated,
  onPrimaryAction,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (section: AppSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#4cd7cb] backdrop-blur-sm border-b border-sky-200 dark:border-slate-800">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('overview');
          }}
          className="font-display text-lg font-bold tracking-tight text-[#f9f9f9] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
        >
          FlujoAnual
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        {isAuthenticated ? (
          <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                    isActive
                      ? 'text-teal-800 dark:text-teal-300 border-teal-600'
                      : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-teal-700 dark:hover:text-teal-300 hover:border-sky-300 dark:hover:border-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav aria-label="Características" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            <a href="#resumen" className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0">
              Resumen anual
            </a>
            <a href="#matriz" className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0">
              Control mensual
            </a>
            <a href="#presupuesto" className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0">
              Presupuestos
            </a>
            <a href="#exportacion" className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0">
              Exportación CSV
            </a>
          </nav>
        )}

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            {isAuthenticated && <Plus className="w-4 h-4 shrink-0" />}
            <span>{isAuthenticated ? 'Nuevo movimiento' : 'Iniciar sesión'}</span>
          </button>

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-sky-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-slate-900 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {isAuthenticated && mobileMenuOpen && (
        <div className="md:hidden border-t border-sky-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-sky-50 dark:bg-slate-900 text-teal-800 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-sky-50/60 dark:hover:bg-slate-900/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
