import { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  CurrencyCode,
  FIELD_LIMITS,
  TransactionInput,
  UserProfile,
} from '../types/finance';
import { db, handleFirestoreError, OperationType } from './firebase';

function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function parseDateParts(date: string): { year: number; month: number } {
  if (!FIELD_LIMITS.DATE_REGEX.test(date)) {
    throw new Error('La fecha debe tener formato AAAA-MM-DD.');
  }
  const [yStr, mStr] = date.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (
    !Number.isInteger(year) ||
    year < FIELD_LIMITS.MIN_YEAR ||
    year > FIELD_LIMITS.MAX_YEAR ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    throw new Error('Año o mes fuera de rango válido.');
  }
  return { year, month };
}

function buildValidatedTransactionPayload(uid: string, input: TransactionInput) {
  const description = sanitizeString(input.description, FIELD_LIMITS.MAX_DESCRIPTION_LEN);
  const category = sanitizeString(input.category, FIELD_LIMITS.MAX_CATEGORY_LEN);
  const paymentMethod = sanitizeString(input.paymentMethod, FIELD_LIMITS.MAX_PAYMENT_METHOD_LEN);
  const notes = sanitizeString(input.notes, FIELD_LIMITS.MAX_NOTES_LEN);
  const amount = Math.round(Number(input.amount) * 100) / 100;

  if (!description) {
    throw new Error('Ingresa una descripción válida.');
  }
  if (!category) {
    throw new Error('Selecciona una categoría.');
  }
  if (!paymentMethod) {
    throw new Error('Selecciona un medio de pago.');
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > FIELD_LIMITS.MAX_AMOUNT) {
    throw new Error('El monto debe ser mayor a 0.');
  }

  const { year, month } = parseDateParts(input.date);

  return {
    ownerId: uid,
    type: input.type,
    amount,
    description,
    category,
    date: input.date,
    year,
    month,
    paymentMethod,
    notes,
  };
}

function slugifyBudgetKey(category: string): string {
  const normalized = category
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  return normalized || 'categoria';
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const displayName = sanitizeString(
      user.displayName || user.email?.split('@')[0] || 'Usuario',
      FIELD_LIMITS.MAX_DISPLAY_NAME_LEN
    );

    const newProfile: UserProfile = {
      uid: user.uid,
      displayName,
      currency: 'PEN',
      annualSavingsGoal: 12000,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, newProfile);
    return {
      ...newProfile,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<Pick<UserProfile, 'currency' | 'annualSavingsGoal' | 'displayName'>>
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.currency) {
    payload.currency = updates.currency as CurrencyCode;
  }
  if (typeof updates.annualSavingsGoal === 'number') {
    const safeGoal = Math.max(
      0,
      Math.min(FIELD_LIMITS.MAX_AMOUNT, Math.round(updates.annualSavingsGoal * 100) / 100)
    );
    payload.annualSavingsGoal = safeGoal;
  }
  if (typeof updates.displayName === 'string') {
    const cleanName = sanitizeString(updates.displayName, FIELD_LIMITS.MAX_DISPLAY_NAME_LEN);
    if (cleanName) {
      payload.displayName = cleanName;
    }
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createTransaction(uid: string, input: TransactionInput): Promise<string> {
  const path = 'transactions';
  const payload = buildValidatedTransactionPayload(uid, input);
  try {
    const ref = await addDoc(collection(db, path), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTransaction(
  uid: string,
  id: string,
  input: TransactionInput
): Promise<void> {
  const path = `transactions/${id}`;
  const payload = buildValidatedTransactionPayload(uid, input);
  try {
    await updateDoc(doc(db, 'transactions', id), {
      type: payload.type,
      amount: payload.amount,
      description: payload.description,
      category: payload.category,
      date: payload.date,
      year: payload.year,
      month: payload.month,
      paymentMethod: payload.paymentMethod,
      notes: payload.notes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTransaction(id: string): Promise<void> {
  const path = `transactions/${id}`;
  try {
    await deleteDoc(doc(db, 'transactions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertBudget(
  uid: string,
  year: number,
  category: string,
  monthlyLimit: number
): Promise<void> {
  const cleanCategory = sanitizeString(category, FIELD_LIMITS.MAX_CATEGORY_LEN);
  const safeLimit = Math.max(
    0,
    Math.min(FIELD_LIMITS.MAX_AMOUNT, Math.round(Number(monthlyLimit) * 100) / 100)
  );
  const budgetId = `${uid}_${year}_${slugifyBudgetKey(cleanCategory)}`.slice(
    0,
    FIELD_LIMITS.MAX_ID_LEN
  );
  const path = `budgets/${budgetId}`;
  const ref = doc(db, 'budgets', budgetId);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        year,
        category: cleanCategory,
        monthlyLimit: safeLimit,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        year,
        category: cleanCategory,
        monthlyLimit: safeLimit,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBudget(id: string): Promise<void> {
  const path = `budgets/${id}`;
  try {
    await deleteDoc(doc(db, 'budgets', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleYearData(uid: string, year: number): Promise<void> {
  const path = 'transactions';
  const samples: TransactionInput[] = [
    {
      type: 'income',
      amount: 4200,
      description: 'Salario mensual — Enero',
      category: 'Salario',
      date: `${year}-01-28`,
      paymentMethod: 'Transferencia',
      notes: 'Pago regular de nómina',
    },
    {
      type: 'expense',
      amount: 1350,
      description: 'Alquiler departamento',
      category: 'Vivienda',
      date: `${year}-01-05`,
      paymentMethod: 'Transferencia',
      notes: 'Renta mensual',
    },
    {
      type: 'expense',
      amount: 680,
      description: 'Supermercado y despensa',
      category: 'Alimentación',
      date: `${year}-02-14`,
      paymentMethod: 'Tarjeta de débito',
      notes: 'Compras del mes',
    },
    {
      type: 'income',
      amount: 4200,
      description: 'Salario mensual — Marzo',
      category: 'Salario',
      date: `${year}-03-28`,
      paymentMethod: 'Transferencia',
      notes: 'Pago regular de nómina',
    },
    {
      type: 'income',
      amount: 1650,
      description: 'Consultoría independiente',
      category: 'Honorarios',
      date: `${year}-04-12`,
      paymentMethod: 'Transferencia',
      notes: 'Proyecto de diseño financiero',
    },
    {
      type: 'expense',
      amount: 420,
      description: 'Electricidad, agua e internet',
      category: 'Servicios',
      date: `${year}-05-18`,
      paymentMethod: 'Billetera digital',
      notes: 'Recibos del hogar',
    },
    {
      type: 'income',
      amount: 4350,
      description: 'Salario mensual — Julio',
      category: 'Salario',
      date: `${year}-07-28`,
      paymentMethod: 'Transferencia',
      notes: 'Incluye ajuste salarial',
    },
    {
      type: 'expense',
      amount: 950,
      description: 'Curso anual de especialización',
      category: 'Educación',
      date: `${year}-08-09`,
      paymentMethod: 'Tarjeta de crédito',
      notes: 'Pago único anual',
    },
    {
      type: 'income',
      amount: 2100,
      description: 'Bono trimestral por objetivos',
      category: 'Bonos',
      date: `${year}-10-20`,
      paymentMethod: 'Transferencia',
      notes: 'Bonificación Q3',
    },
    {
      type: 'expense',
      amount: 540,
      description: 'Movilidad y mantenimiento',
      category: 'Transporte',
      date: `${year}-11-11`,
      paymentMethod: 'Tarjeta de débito',
      notes: 'Combustible y peajes',
    },
  ];

  try {
    const batch = writeBatch(db);
    for (const item of samples) {
      const payload = buildValidatedTransactionPayload(uid, item);
      const docRef = doc(collection(db, path));
      batch.set(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
