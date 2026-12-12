import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  Moon,
  Sun,
  Wallet,
} from 'lucide-react';
import {
  AppSection,
  BudgetRecord,
  CURRENCY_OPTIONS,
  CurrencyCode,
  MonthlySummary,
  TransactionInput,
  TransactionRecord,
  UserProfile,
} from './types/finance';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import {
  createTransaction,
  deleteBudget,
  deleteTransaction,
  ensureUserProfile,
  seedSampleYearData,
  updateTransaction,
  updateUserPreferences,
  upsertBudget,
} from './lib/financeService';
import { formatCurrency, MONTH_NAMES_ES, MONTH_SHORT_ES } from './lib/format';
import { TopBar } from './components/TopBar';
import { AuthGate } from './components/AuthGate';
import { AnnualCharts } from './components/AnnualCharts';
import { MonthlyMatrix } from './components/MonthlyMatrix';
import { TransactionsLedger } from './components/TransactionsLedger';
import { BudgetManager } from './components/BudgetManager';
import { TransactionModal } from './components/TransactionModal';

export default function App() {
  const currentYear = new Date().getFullYear();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeYear, setActiveYear] = useState<number>(currentYear);
  const [activeSection, setActiveSection] = useState<AppSection>('overview');
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);

  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [budgets, setBudgets] = useState<BudgetRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [modalDefaultMonth, setModalDefaultMonth] = useState<number | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('flujoanual_theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('flujoanual_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('flujoanual_theme', 'light');
    }
  }, [isDark]);

  // Auth State Subscription
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setTransactions([]);
        setBudgets([]);
      }
    });
    return unsubscribe;
  }, []);

  // Load/Create User Profile
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    ensureUserProfile(user)
      .then((loaded) => {
        if (active) setProfile(loaded);
      })
      .catch((err) => {
        console.error('Error loading profile:', err);
      });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Live Sync Transactions & Budgets for Selected Year
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    setLoadingData(true);

    const txQuery = query(
      collection(db, 'transactions'),
      where('ownerId', '==', uid),
      where('year', '==', activeYear),
      limit(500)
    );

    const budgetQuery = query(
      collection(db, 'budgets'),
      where('ownerId', '==', uid),
      where('year', '==', activeYear),
      limit(50)
    );

    const unsubTx = onSnapshot(
      txQuery,
      (snapshot) => {
        const list: TransactionRecord[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<TransactionRecord, 'id'>),
        }));
        setTransactions(list);
        setLoadingData(false);
      },
      (error) => {
        setLoadingData(false);
        handleFirestoreError(error, OperationType.LIST, 'transactions');
      }
    );

    const unsubBudgets = onSnapshot(
      budgetQuery,
      (snapshot) => {
        const list: BudgetRecord[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<BudgetRecord, 'id'>),
        }));
        setBudgets(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'budgets');
      }
    );

    return () => {
      unsubTx();
      unsubBudgets();
    };
  }, [authReady, uid, activeYear]);

  const handleSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError('No se pudo completar el inicio de sesión. Intenta nuevamente.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const currency: CurrencyCode = profile?.currency ?? 'PEN';
  const annualSavingsGoal = profile?.annualSavingsGoal ?? 12000;

  // Compute 12-Month Summary
  const monthlySummaries: MonthlySummary[] = useMemo(() => {
    const buckets = Array.from({ length: 12 }, (_, idx) => ({
      month: idx + 1,
      name: MONTH_NAMES_ES[idx],
      shortName: MONTH_SHORT_ES[idx],
      income: 0,
      expense: 0,
      count: 0,
    }));

    for (const tx of transactions) {
      const idx = tx.month - 1;
      if (idx >= 0 && idx < 12) {
        buckets[idx].count += 1;
        if (tx.type === 'income') {
          buckets[idx].income += tx.amount;
        } else {
          buckets[idx].expense += tx.amount;
        }
      }
    }

    let runningNet = 0;
    return buckets.map((b) => {
      const net = b.income - b.expense;
      runningNet += net;
      const savingsRate = b.income > 0 ? (net / b.income) * 100 : 0;
      return {
        ...b,
        net,
        cumulativeNet: runningNet,
        savingsRate,
      };
    });
  }, [transactions]);

  const annualTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    let activeMonths = 0;
    for (const m of monthlySummaries) {
      income += m.income;
      expense += m.expense;
      if (m.count > 0) activeMonths += 1;
    }
    const net = income - expense;
    const savingsRate = income > 0 ? (net / income) * 100 : 0;
    const divisor = activeMonths > 0 ? activeMonths : 12;
    return {
      income,
      expense,
      net,
      savingsRate,
      avgMonthlyIncome: income / divisor,
      avgMonthlyExpense: expense / divisor,
      activeMonths,
    };
  }, [monthlySummaries]);

  const recentTransactions = useMemo(() => {
    return transactions
      .filter((tx) => selectedMonth === null || tx.month === selectedMonth)
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  }, [transactions, selectedMonth]);

  const modalDefaultDate = useMemo(() => {
    const today = new Date();
    const targetMonth =
      modalDefaultMonth ??
      selectedMonth ??
      (activeYear === today.getFullYear() ? today.getMonth() + 1 : 1);
    const day =
      activeYear === today.getFullYear() && targetMonth === today.getMonth() + 1
        ? today.getDate()
        : 1;
    return `${activeYear}-${String(targetMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }, [activeYear, selectedMonth, modalDefaultMonth]);

  const handleOpenCreateModal = (monthOverride: number | null = null) => {
    setEditingTx(null);
    setModalDefaultMonth(monthOverride);
    setModalOpen(true);
  };

  const handleOpenEditModal = (tx: TransactionRecord) => {
    setEditingTx(tx);
    setModalDefaultMonth(null);
    setModalOpen(true);
  };

  const handleModalSubmit = async (input: TransactionInput) => {
    if (!uid) return;
    if (editingTx) {
      await updateTransaction(uid, editingTx.id, input);
    } else {
      await createTransaction(uid, input);
    }
  };

  const handleDeleteTransaction = async (tx: TransactionRecord) => {
    await deleteTransaction(tx.id);
  };

  const handleCurrencyChange = async (nextCurrency: CurrencyCode) => {
    if (!uid) return;
    setProfile((prev) => (prev ? { ...prev, currency: nextCurrency } : prev));
    await updateUserPreferences(uid, { currency: nextCurrency });
  };

  const handleUpdateSavingsGoal = async (goal: number) => {
    if (!uid) return;
    setProfile((prev) => (prev ? { ...prev, annualSavingsGoal: goal } : prev));
    await updateUserPreferences(uid, { annualSavingsGoal: goal });
  };

  const handleSaveBudget = async (category: string, monthlyLimit: number) => {
    if (!uid) return;
    await upsertBudget(uid, activeYear, category, monthlyLimit);
  };

  const handleSeedSample = async () => {
    if (!uid) return;
    setIsSeeding(true);
    try {
      await seedSampleYearData(uid, activeYear);
    } finally {
      setIsSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-white dark:bg-slate-950 flex items-center justify-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">Cargando espacio financiero...</p>
      </div>
    );
  }

  return (
    <div id="top" className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <TopBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        isAuthenticated={Boolean(user)}
        onPrimaryAction={() => (user ? handleOpenCreateModal() : handleSignIn())}
      />

      {!user ? (
        <AuthGate
          onSignIn={handleSignIn}
          isSigningIn={isSigningIn}
          authError={authError}
        />
      ) : (
        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Workspace Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 bg-sky-50/70 dark:bg-slate-900/70 border border-sky-200 dark:border-slate-800 rounded-lg">
            <div className="flex flex-wrap items-center gap-4">
              <div className="inline-flex items-center bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-md h-9">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMonth(null);
                    setActiveYear((y) => Math.max(2000, y - 1));
                  }}
                  aria-label="Año anterior"
                  className="px-2.5 h-full text-slate-600 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-sky-50 dark:hover:bg-slate-800 rounded-l-md cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-3 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {activeYear}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMonth(null);
                    setActiveYear((y) => Math.min(2100, y + 1));
                  }}
                  aria-label="Año siguiente"
                  className="px-2.5 h-full text-slate-600 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 hover:bg-sky-50 dark:hover:bg-slate-800 rounded-r-md cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-2 text-[19px] font-bold italic">
                  <span>Ejercicio fiscal {activeYear}</span>
                  <Wallet className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0 not-italic" aria-hidden="true" />
                </span>
                {selectedMonth !== null && (
                  <>
                    <span className="mx-1" aria-hidden="true">·</span>
                    <span className="font-medium text-teal-700 dark:text-teal-400">
                      Mes: {MONTH_NAMES_ES[selectedMonth - 1]}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={currency}
                onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                aria-label="Moneda principal"
                className="h-9 px-2.5 text-xs font-medium bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
                className="inline-flex items-center justify-center w-9 h-9 bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-md text-slate-600 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <div className="flex items-center gap-2 pl-2 border-l border-sky-200 dark:border-slate-800">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 max-w-[140px] truncate">
                  {profile?.displayName || user.displayName || 'Mi cuenta'}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                  className="inline-flex items-center gap-1 px-2.5 h-9 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-teal-800 dark:hover:text-slate-100 hover:bg-white dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Salir</span>
                </button>
              </div>
            </div>
          </div>

          {/* 4-Column Annual KPI Strip */}
          <section
            aria-label="Indicadores anuales"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg p-5 space-y-1.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Ingresos del año {activeYear}
              </p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-teal-700 dark:text-teal-400">
                {formatCurrency(annualTotals.income, currency)}
              </p>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Prom. mensual: {formatCurrency(annualTotals.avgMonthlyIncome, currency)}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg p-5 space-y-1.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Egresos del año {activeYear}
              </p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                {formatCurrency(annualTotals.expense, currency)}
              </p>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Prom. mensual: {formatCurrency(annualTotals.avgMonthlyExpense, currency)}
              </p>
            </div>

            <div className="bg-sky-50/60 dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg p-5 space-y-1.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Balance neto anual
              </p>
              <p
                className={`font-mono text-2xl font-semibold tabular-nums ${
                  annualTotals.net >= 0
                    ? 'text-sky-700 dark:text-sky-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {annualTotals.net >= 0 ? '+' : ''}
                {formatCurrency(annualTotals.net, currency)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {annualTotals.net > 0
                  ? 'Superávit'
                  : annualTotals.net < 0
                  ? 'Déficit'
                  : 'Equilibrado'}{' '}
                · Ahorro {annualTotals.savingsRate.toFixed(1)}%
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg p-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Meta de ahorro anual
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSection('budgets')}
                  className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  Ajustar
                </button>
              </div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {annualSavingsGoal > 0
                  ? `${Math.max(0, (annualTotals.net / annualSavingsGoal) * 100).toFixed(1)}%`
                  : 'Sin meta'}
              </p>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Objetivo: {formatCurrency(annualSavingsGoal, currency)}
              </p>
            </div>
          </section>

          {/* Active Section Content */}
          {activeSection === 'overview' && (
            <div className="space-y-6">
              <AnnualCharts
                monthlySummaries={monthlySummaries}
                transactions={transactions}
                currency={currency}
                annualSavingsGoal={annualSavingsGoal}
                selectedMonth={selectedMonth}
                onSelectMonth={setSelectedMonth}
              />

              {/* Recent Movements Strip */}
              <section className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-sky-200 dark:border-slate-800 bg-sky-50/40 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      Últimos movimientos {selectedMonth !== null ? `en ${MONTH_NAMES_ES[selectedMonth - 1]}` : `de ${activeYear}`}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Vista rápida de los registros más recientes
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('ledger')}
                    className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Abrir libro completo
                  </button>
                </div>

                {loadingData ? (
                  <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
                    Sincronizando movimientos...
                  </div>
                ) : recentTransactions.length === 0 ? (
                  <div className="py-10 px-6 text-center space-y-3">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No hay movimientos registrados para este periodo en {activeYear}.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleOpenCreateModal()}
                        className="px-4 py-2 text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-md transition-colors cursor-pointer"
                      >
                        Registrar primer movimiento
                      </button>
                      {transactions.length === 0 && (
                        <button
                          type="button"
                          onClick={handleSeedSample}
                          disabled={isSeeding}
                          className="px-4 py-2 text-sm font-medium text-sky-700 dark:text-slate-200 border border-sky-200 dark:border-slate-700 hover:bg-sky-50 dark:hover:bg-slate-800 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {isSeeding ? 'Cargando ejemplo...' : 'Cargar datos de ejemplo'}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-sky-100 dark:divide-slate-800/70">
                    {recentTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        onClick={() => handleOpenEditModal(tx)}
                        className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-sky-50/60 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {tx.description}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            <span>{tx.type === 'income' ? 'Ingreso' : 'Egreso'}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{tx.category}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{tx.date}</span>
                          </p>
                        </div>
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                            tx.type === 'income'
                              ? 'text-teal-700 dark:text-teal-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatCurrency(tx.amount, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeSection === 'ledger' && (
            <TransactionsLedger
              year={activeYear}
              transactions={transactions}
              currency={currency}
              selectedMonth={selectedMonth}
              onSelectMonth={setSelectedMonth}
              onCreateNew={() => handleOpenCreateModal()}
              onEdit={handleOpenEditModal}
              onDelete={handleDeleteTransaction}
              onSeedSample={handleSeedSample}
              isSeeding={isSeeding}
              isLoading={loadingData}
            />
          )}

          {activeSection === 'matrix' && (
            <MonthlyMatrix
              year={activeYear}
              monthlySummaries={monthlySummaries}
              currency={currency}
              selectedMonth={selectedMonth}
              onSelectMonth={setSelectedMonth}
              onQuickAddInMonth={(m) => handleOpenCreateModal(m)}
            />
          )}

          {activeSection === 'budgets' && (
            <BudgetManager
              year={activeYear}
              currency={currency}
              annualSavingsGoal={annualSavingsGoal}
              onUpdateSavingsGoal={handleUpdateSavingsGoal}
              budgets={budgets}
              transactions={transactions}
              selectedMonth={selectedMonth}
              onSaveBudget={handleSaveBudget}
              onDeleteBudget={deleteBudget}
            />
          )}
        </main>
      )}

      <footer className="border-t border-sky-200 dark:border-slate-800 bg-sky-50/40 dark:bg-slate-950 py-5 px-4 sm:px-6 mt-auto">
        <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>FlujoAnual · Control anual de ingresos y egresos</span>
          <span>Datos privados sincronizados por cuenta</span>
        </div>
      </footer>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
        editingTransaction={editingTx}
        defaultDate={modalDefaultDate}
        currency={currency}
      />
    </div>
  );
}
