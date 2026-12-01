import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Budget, Category, Transaction } from '../types';
import { DEFAULT_CATEGORIES } from '../constants/categories';

const STORAGE_KEY = 'budget-data';

interface StoredData {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
}

interface BudgetContextValue extends StoredData {
  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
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

export function BudgetProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<StoredData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);

  // Açılışta kayıtlı veriyi oku
  useEffect(() => {
    async function load() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          setData({ ...EMPTY_DATA, ...(JSON.parse(raw) as Partial<StoredData>) });
        }
      } catch {
        // Okunamazsa boş veriyle başla
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Veri her değiştiğinde kaydet (okuma bitmeden kaydetme)
  useEffect(() => {
    if (loading) {
      return;
    }
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [data, loading]);

  const addTransaction = useCallback((transaction: Omit<Transaction, 'id'>) => {
    setData(prev => ({
      ...prev,
      transactions: [{ ...transaction, id: createId() }, ...prev.transactions],
    }));
  }, []);

  const updateTransaction = useCallback(
    (id: string, patch: Partial<Omit<Transaction, 'id'>>) => {
      setData(prev => ({
        ...prev,
        transactions: prev.transactions.map(t => (t.id === id ? { ...t, ...patch } : t)),
      }));
    },
    [],
  );

  const removeTransaction = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      transactions: prev.transactions.filter(t => t.id !== id),
    }));
  }, []);

  const setBudget = useCallback((categoryId: string, limit: number) => {
    setData(prev => ({
      ...prev,
      budgets: [...prev.budgets.filter(b => b.categoryId !== categoryId), { categoryId, limit }],
    }));
  }, []);

  const addCategory = useCallback((category: Omit<Category, 'id'>) => {
    setData(prev => ({
      ...prev,
      categories: [...prev.categories, { ...category, id: 'c' + createId() }],
    }));
  }, []);

  const removeCategory = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      categories: prev.categories.filter(c => c.id !== id),
      budgets: prev.budgets.filter(b => b.categoryId !== id),
    }));
  }, []);

  const value = useMemo(
    () => ({
      ...data,
      addTransaction,
      updateTransaction,
      removeTransaction,
      setBudget,
      addCategory,
      removeCategory,
    }),
    [data, addTransaction, updateTransaction, removeTransaction, setBudget, addCategory, removeCategory],
  );

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" />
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
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
