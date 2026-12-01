import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { Budget, Category, Transaction } from '../types';
import { DEFAULT_CATEGORIES } from '../constants/categories';
import { db } from '../services/firebase';
import { useAuth } from './AuthContext';

const LEGACY_STORAGE_KEY = 'budget-data';
const storageKey = (uid: string) => `budget-data:${uid}`;
const DATA_SCHEMA_VERSION = 2;

interface StoredData {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
}

interface BudgetContextValue extends StoredData {
  error: string | null;
  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  restoreTransaction: (transaction: Transaction) => void;
  updateTransaction: (id: string, patch: Partial<Omit<Transaction, 'id'>>) => void;
  removeTransaction: (id: string) => void;
  setBudget: (categoryId: string, limit: number) => void;
  addCategory: (category: Omit<Category, 'id'>) => void;
  removeCategory: (id: string) => void;
}

const EMPTY_DATA: StoredData = {
  transactions: [],
  categories: DEFAULT_CATEGORIES,
  budgets: [],
};

const BudgetContext = createContext<BudgetContextValue | null>(null);

function createId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function normalizeStoredData(data: Partial<StoredData>): StoredData {
  return {
    transactions: Array.isArray(data.transactions) ? data.transactions : [],
    categories: Array.isArray(data.categories) ? data.categories : DEFAULT_CATEGORIES,
    budgets: Array.isArray(data.budgets) ? data.budgets : [],
  };
}

function mergeById<T>(cloud: T[], local: T[], getId: (item: T) => string): T[] {
  const merged = new Map(cloud.map(item => [getId(item), item]));
  local.forEach(item => merged.set(getId(item), item));
  return [...merged.values()];
}

function mergeStoredData(cloud: StoredData, local: StoredData): StoredData {
  return {
    transactions: mergeById(cloud.transactions, local.transactions, item => item.id),
    categories: mergeById(cloud.categories, local.categories, item => item.id),
    budgets: mergeById(cloud.budgets, local.budgets, item => item.categoryId),
  };
}

async function seedCollection<T extends object>(
  uid: string,
  name: string,
  items: T[],
  getId: (item: T) => string,
): Promise<void> {
  for (let start = 0; start < items.length; start += 450) {
    const batch = writeBatch(db);
    items.slice(start, start + 450).forEach(item => {
      batch.set(doc(db, 'users', uid, name, getId(item)), { ...item });
    });
    await batch.commit();
  }
}

async function migrateLegacyData(uid: string): Promise<void> {
  const schemaRef = doc(db, 'users', uid, 'metadata', 'schema');
  const schemaSnapshot = await getDoc(schemaRef);
  if (schemaSnapshot.exists() && schemaSnapshot.data().version >= DATA_SCHEMA_VERSION) {
    return;
  }

  const legacyCloudRef = doc(db, 'budgets', uid);
  const legacyCloudSnapshot = await getDoc(legacyCloudRef);
  const userCacheRaw = await AsyncStorage.getItem(storageKey(uid));
  const userCache = userCacheRaw
    ? normalizeStoredData(JSON.parse(userCacheRaw) as Partial<StoredData>)
    : null;
  let legacyStorageUsed = false;
  let initialData = EMPTY_DATA;

  if (legacyCloudSnapshot.exists()) {
    initialData = normalizeStoredData(legacyCloudSnapshot.data() as Partial<StoredData>);
  } else if (!userCache) {
    const legacyRaw = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      initialData = normalizeStoredData(JSON.parse(legacyRaw) as Partial<StoredData>);
      legacyStorageUsed = true;
    }
  }

  if (userCache) initialData = mergeStoredData(initialData, userCache);

  await Promise.all([
    seedCollection(uid, 'transactions', initialData.transactions, item => item.id),
    seedCollection(uid, 'categories', initialData.categories, item => item.id),
    seedCollection(uid, 'budgets', initialData.budgets, item => item.categoryId),
  ]);
  await setDoc(schemaRef, { version: DATA_SCHEMA_VERSION });

  if (legacyCloudSnapshot.exists()) {
    await deleteDoc(legacyCloudRef);
  }
  if (legacyStorageUsed) {
    await AsyncStorage.removeItem(LEGACY_STORAGE_KEY);
  }
}

export function BudgetProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  return (
    <BudgetStateProvider key={uid ?? 'signed-out'} uid={uid}>
      {children}
    </BudgetStateProvider>
  );
}

function BudgetStateProvider({ children, uid }: { children: React.ReactNode; uid: string | null }) {
  const [data, setData] = useState<StoredData>(EMPTY_DATA);
  const [loading, setLoading] = useState(Boolean(uid));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;

    const userId = uid;
    let active = true;
    const unsubscribers: (() => void)[] = [];

    async function initialize() {
      const key = storageKey(userId);
      try {
        const raw = await AsyncStorage.getItem(key);
        if (active && raw) {
          setData(normalizeStoredData(JSON.parse(raw) as Partial<StoredData>));
        }
      } catch {
        if (active) setError('Kayıtlı cihaz verisi okunamadı.');
      }

      try {
        await migrateLegacyData(userId);
      } catch {
        if (active) {
          setError('Bulut verisi hazırlanamadı. Bağlantını ve Firestore kurallarını kontrol et.');
          setLoading(false);
        }
        return;
      }

      if (!active) return;

      const ready = { transactions: false, categories: false, budgets: false };
      const markReady = (name: keyof typeof ready) => {
        ready[name] = true;
        if (Object.values(ready).every(Boolean)) setLoading(false);
      };

      const subscribe = <T extends object>(
        name: keyof StoredData,
        onValue: (items: T[]) => void,
      ) => {
        const unsubscribe = onSnapshot(
          collection(db, 'users', userId, name),
          snapshot => {
            if (!active) return;
            onValue(snapshot.docs.map(item => item.data() as T));
            markReady(name);
          },
          () => {
            if (!active) return;
            setError('Bulut verisi alınamadı. Cihazdaki son kayıt gösteriliyor.');
            setLoading(false);
          },
        );
        unsubscribers.push(unsubscribe);
      };

      subscribe<Transaction>('transactions', transactions =>
        setData(previous => ({ ...previous, transactions })),
      );
      subscribe<Category>('categories', categories =>
        setData(previous => ({ ...previous, categories })),
      );
      subscribe<Budget>('budgets', budgets =>
        setData(previous => ({ ...previous, budgets })),
      );
    }

    void initialize();

    return () => {
      active = false;
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, [uid]);

  useEffect(() => {
    if (!uid || loading) return;
    AsyncStorage.setItem(storageKey(uid), JSON.stringify(data)).catch(() => {
      setError('Değişiklikler cihaza kaydedilemedi.');
    });
  }, [data, loading, uid]);

  const reportCloudWrite = useCallback((operation: Promise<unknown>, message: string) => {
    operation.then(
      () => setError(null),
      () => setError(message),
    );
  }, []);

  const getUid = useCallback(() => {
    if (!uid) {
      setError('Bu işlemi yapmak için önce giriş yapmalısın.');
      return null;
    }
    return uid;
  }, [uid]);

  const addTransaction = useCallback(
    (transaction: Omit<Transaction, 'id'>) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      const created = { ...transaction, id: createId() };
      setData(previous => ({ ...previous, transactions: [created, ...previous.transactions] }));
      reportCloudWrite(
        setDoc(doc(db, 'users', ownerUid, 'transactions', created.id), created),
        'İşlem cihaza eklendi ancak buluta kaydedilemedi.',
      );
    },
    [getUid, reportCloudWrite],
  );

  const updateTransaction = useCallback(
    (id: string, patch: Partial<Omit<Transaction, 'id'>>) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      setData(previous => ({
        ...previous,
        transactions: previous.transactions.map(item =>
          item.id === id ? { ...item, ...patch } : item,
        ),
      }));
      const updates: Record<string, unknown> = { ...patch };
      if ('note' in patch && patch.note === undefined) updates.note = deleteField();
      reportCloudWrite(
        updateDoc(doc(db, 'users', ownerUid, 'transactions', id), updates),
        'İşlem değişikliği cihaza kaydedildi ancak buluta eşitlenemedi.',
      );
    },
    [getUid, reportCloudWrite],
  );

  const removeTransaction = useCallback(
    (id: string) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      setData(previous => ({
        ...previous,
        transactions: previous.transactions.filter(item => item.id !== id),
      }));
      reportCloudWrite(
        deleteDoc(doc(db, 'users', ownerUid, 'transactions', id)),
        'İşlem cihazdan kaldırıldı ancak buluttan silinemedi.',
      );
    },
    [getUid, reportCloudWrite],
  );

  const restoreTransaction = useCallback(
    (transaction: Transaction) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      setData(previous => ({
        ...previous,
        transactions: previous.transactions.some(item => item.id === transaction.id)
          ? previous.transactions
          : [transaction, ...previous.transactions],
      }));
      reportCloudWrite(
        setDoc(
          doc(db, 'users', ownerUid, 'transactions', transaction.id),
          transaction,
        ),
        'İşlem cihazda geri alındı ancak buluta kaydedilemedi.',
      );
    },
    [getUid, reportCloudWrite],
  );

  const setBudget = useCallback(
    (categoryId: string, limit: number) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      setData(previous => ({
        ...previous,
        budgets: [
          ...previous.budgets.filter(item => item.categoryId !== categoryId),
          ...(limit > 0 ? [{ categoryId, limit }] : []),
        ],
      }));
      const budgetRef = doc(db, 'users', ownerUid, 'budgets', categoryId);
      reportCloudWrite(
        limit > 0 ? setDoc(budgetRef, { categoryId, limit }) : deleteDoc(budgetRef),
        'Bütçe değişikliği cihaza kaydedildi ancak buluta eşitlenemedi.',
      );
    },
    [getUid, reportCloudWrite],
  );

  const addCategory = useCallback(
    (category: Omit<Category, 'id'>) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      const created = { ...category, id: 'c' + createId() };
      setData(previous => ({ ...previous, categories: [...previous.categories, created] }));
      reportCloudWrite(
        setDoc(doc(db, 'users', ownerUid, 'categories', created.id), created),
        'Kategori cihaza eklendi ancak buluta kaydedilemedi.',
      );
    },
    [getUid, reportCloudWrite],
  );

  const removeCategory = useCallback(
    (id: string) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      setData(previous => ({
        ...previous,
        categories: previous.categories.filter(category => category.id !== id),
        budgets: previous.budgets.filter(budget => budget.categoryId !== id),
      }));
      reportCloudWrite(
        Promise.all([
          deleteDoc(doc(db, 'users', ownerUid, 'categories', id)),
          deleteDoc(doc(db, 'users', ownerUid, 'budgets', id)),
        ]),
        'Kategori cihazdan kaldırıldı ancak buluttan silinemedi.',
      );
    },
    [getUid, reportCloudWrite],
  );

  const value = useMemo(
    () => ({
      ...data,
      error,
      addTransaction,
      restoreTransaction,
      updateTransaction,
      removeTransaction,
      setBudget,
      addCategory,
      removeCategory,
    }),
    [
      data,
      error,
      addTransaction,
      restoreTransaction,
      updateTransaction,
      removeTransaction,
      setBudget,
      addCategory,
      removeCategory,
    ],
  );

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Veriler yükleniyor...</Text>
      </View>
    );
  }

  return <BudgetContext.Provider value={value}>{children}</BudgetContext.Provider>;
}

export function useBudget(): BudgetContextValue {
  const context = useContext(BudgetContext);
  if (!context) {
    throw new Error('useBudget, BudgetProvider içinde kullanılmalı');
  }
  return context;
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  loadingText: { color: '#64748b' },
});
