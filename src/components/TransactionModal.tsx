import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CurrencyCode,
  EXPENSE_CATEGORIES,
  FIELD_LIMITS,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  TransactionInput,
  TransactionRecord,
  TransactionType,
} from '../types/finance';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: TransactionInput) => Promise<void>;
  editingTransaction: TransactionRecord | null;
  defaultDate: string;
  currency: CurrencyCode;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  editingTransaction,
  defaultDate,
  currency,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(defaultDate);
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(String(editingTransaction.amount));
      setDescription(editingTransaction.description);
      setCategory(editingTransaction.category);
      setDate(editingTransaction.date);
      setPaymentMethod(editingTransaction.paymentMethod);
      setNotes(editingTransaction.notes);
    } else {
      setType('expense');
      setAmount('');
      setDescription('');
      setCategory(EXPENSE_CATEGORIES[0]);
      setDate(defaultDate);
      setPaymentMethod(PAYMENT_METHODS[0]);
      setNotes('');
    }
    setError(null);
  }, [isOpen, editingTransaction, defaultDate]);

  if (!isOpen) return null;

  const categoriesForType = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextList = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextList.includes(category as never)) {
      setCategory(nextList[0]);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Ingresa un monto válido mayor a 0.');
      return;
    }
    if (!description.trim()) {
      setError('Ingresa una descripción para el movimiento.');
      return;
    }
    if (!FIELD_LIMITS.DATE_REGEX.test(date)) {
      setError('Selecciona una fecha válida.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        type,
        amount: parsedAmount,
        description: description.trim().slice(0, FIELD_LIMITS.MAX_DESCRIPTION_LEN),
        category,
        date,
        paymentMethod,
        notes: notes.trim().slice(0, FIELD_LIMITS.MAX_NOTES_LEN),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el movimiento.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 rounded-lg shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-sky-200 dark:border-slate-800 bg-sky-50/50 dark:bg-slate-900 flex items-center justify-between">
          <h2 id="tx-modal-title" className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            {editingTransaction ? 'Editar movimiento' : 'Registrar movimiento'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-1.5 text-slate-400 hover:text-teal-700 dark:hover:text-slate-200 rounded hover:bg-sky-100/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
          {/* Type Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-sky-50 dark:bg-slate-800 border border-sky-200/70 dark:border-slate-700 rounded-md">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-2 text-sm font-medium rounded transition-colors cursor-pointer ${
                type === 'expense'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Egreso
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`py-2 text-sm font-medium rounded transition-colors cursor-pointer ${
                type === 'income'
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Ingreso
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tx-amount"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Monto ({currency})
              </label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-sky-50/40 dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Fecha
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-sky-50/40 dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-description"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Descripción
            </label>
            <input
              id="tx-description"
              type="text"
              required
              maxLength={FIELD_LIMITS.MAX_DESCRIPTION_LEN}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={type === 'income' ? 'Ej. Salario mensual o proyecto' : 'Ej. Alquiler, supermercado, electricidad'}
              className="w-full h-10 px-3 text-sm bg-sky-50/40 dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tx-category"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Categoría
              </label>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-sky-50/40 dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {categoriesForType.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tx-payment"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Medio de pago
              </label>
              <select
                id="tx-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-sky-50/40 dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-notes"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Notas (opcional)
            </label>
            <textarea
              id="tx-notes"
              rows={2}
              maxLength={FIELD_LIMITS.MAX_NOTES_LEN}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Referencia, comprobante o detalle adicional"
              className="w-full p-3 text-sm bg-sky-50/40 dark:bg-slate-950 border border-sky-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
            />
          </div>

          {error && (
            <p className="text-sm text-rose-700 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-sky-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting
                ? 'Guardando...'
                : editingTransaction
                ? 'Guardar cambios'
                : 'Registrar movimiento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
