import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { Budget, Category, Transaction } from '../types';
import { DEFAULT_CATEGORIES } from '../constants/categories';
import { db } from '../services/firebase';
import { useAuth } from './AuthContext';
import {
  isPendingWrite,
  mergePendingWrites,
  PendingWrite,
} from '../services/offlineSync';

const LEGACY_STORAGE_KEY = 'budget-data';
const storageKey = (uid: string) => `budget-data:${uid}`;
const syncQueueKey = (uid: string) => `budget-sync-queue:${uid}`;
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

function writeRef(uid: string, write: PendingWrite) {
  return doc(db, 'users', uid, write.collection, write.documentId);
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
  const dataRef = useRef(data);
  const queueRef = useRef<PendingWrite[]>([]);
  const queueWritesRef = useRef<Promise<void>>(Promise.resolve());
  const latestQueueWriteRef = useRef<Promise<void>>(Promise.resolve());
  const queueStorageValidRef = useRef(true);
  const onlineRef = useRef(false);
  const cloudReadyRef = useRef(false);
  const activeRef = useRef(false);
  const flushingRef = useRef(false);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushQueueRef = useRef<() => Promise<void>>(async () => {});

  const updateData = useCallback((update: (previous: StoredData) => StoredData) => {
    const next = update(dataRef.current);
    dataRef.current = next;
    setData(next);
  }, []);

  const persistQueue = useCallback(() => {
    if (!uid) return Promise.resolve();
    const write = queueWritesRef.current.then(() =>
      AsyncStorage.setItem(syncQueueKey(uid), JSON.stringify(queueRef.current)),
    );
    queueWritesRef.current = write.catch(() => {});
    latestQueueWriteRef.current = write;
    return write;
  }, [uid]);

  const flushQueue = useCallback(async () => {
    if (!uid || !activeRef.current || !onlineRef.current || !cloudReadyRef.current || flushingRef.current) {
      return;
    }

    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    flushingRef.current = true;

    try {
      await latestQueueWriteRef.current;
      while (
        activeRef.current &&
        onlineRef.current &&
        cloudReadyRef.current &&
        queueRef.current.length > 0
      ) {
        const write = queueRef.current[0];
        const ref = writeRef(uid, write);
        if (write.kind === 'delete') {
          await deleteDoc(ref);
        } else {
          await setDoc(ref, write.data);
        }
        queueRef.current = queueRef.current.filter(item => item.id !== write.id);
        await persistQueue();
      }

      if (activeRef.current && onlineRef.current) {
        setError(
          queueRef.current.length > 0
            ? 'Değişiklikler eşitleniyor...'
            : null,
        );
      }
    } catch {
      if (activeRef.current) {
        setError('Bulut eşitlemesi başarısız oldu. Değişiklikler cihazda saklandı; yeniden denenecek.');
        retryTimerRef.current = setTimeout(() => {
          retryTimerRef.current = null;
          void flushQueueRef.current();
        }, 15000);
      }
    } finally {
      flushingRef.current = false;
    }
  }, [persistQueue, uid]);

  useEffect(() => {
    flushQueueRef.current = flushQueue;
  }, [flushQueue]);

  const enqueueWrite = useCallback(
    (write: PendingWrite) => {
      if (!queueStorageValidRef.current) {
        setError('Senkronizasyon kuyruğu okunamadı; yeni değişiklikler eşitlenemiyor.');
        return;
      }
      queueRef.current = [...queueRef.current, write];
      void persistQueue().then(
        () => {
          void flushQueue();
        },
        () => {
          if (activeRef.current) {
            setError('Değişiklik cihaz belleğine kaydedilemedi; uygulamayı kapatmadan önce tekrar dene.');
          }
        },
      );
    },
    [flushQueue, persistQueue],
  );

  useEffect(() => {
    activeRef.current = Boolean(uid);
    if (!uid) return;

    const userId = uid;
    let active = true;
    let cloudConnecting = false;
    let cloudReady = false;
    let queueLoaded = false;
    const unsubscribers: (() => void)[] = [];
    const networkSubscription = Network.addNetworkStateListener(state => {
      onlineRef.current = Boolean(state.isInternetReachable ?? state.isConnected);
      if (onlineRef.current) {
        void connectToCloud();
      } else if (active) {
        setError('Çevrimdışısın. Değişiklikler cihazda saklanıp bağlantı gelince eşitlenecek.');
      }
    });

    async function connectToCloud() {
      if (!active || !queueLoaded || !onlineRef.current) return;
      if (cloudReady) {
        void flushQueue();
        return;
      }
      if (cloudConnecting) return;
      cloudConnecting = true;
      try {
        await migrateLegacyData(userId);
        if (!active) return;
        cloudReady = true;
        cloudReadyRef.current = true;
        setError(queueRef.current.length > 0 ? 'Bekleyen değişiklikler eşitleniyor...' : null);

        const ready = { transactions: false, categories: false, budgets: false };
        const markReady = (name: keyof typeof ready) => {
          ready[name] = true;
          if (Object.values(ready).every(Boolean)) setLoading(false);
        };

        const subscribe = (name: keyof StoredData) => {
          const unsubscribe = onSnapshot(
            collection(db, 'users', userId, name),
            snapshot => {
              if (!active) return;
              const cloudData = {
                ...dataRef.current,
                [name]: snapshot.docs.map(item => item.data()),
              };
              updateData(() => mergePendingWrites(cloudData, queueRef.current));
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
        subscribe('transactions');
        subscribe('categories');
        subscribe('budgets');
        void flushQueue();
      } catch {
        queueStorageValidRef.current = false;
        if (active) {
          setError('Bulut verisi hazırlanamadı. Değişiklikler cihazda saklanıp bağlantı gelince eşitlenecek.');
          setLoading(false);
          if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
          retryTimerRef.current = setTimeout(() => {
            retryTimerRef.current = null;
            if (active && onlineRef.current && !cloudReady) void connectToCloud();
          }, 15000);
        }
      } finally {
        cloudConnecting = false;
      }
    }

    async function initialize() {
      const key = storageKey(userId);
      try {
        const raw = await AsyncStorage.getItem(key);
        if (active && raw) {
          updateData(() => normalizeStoredData(JSON.parse(raw) as Partial<StoredData>));
        }
      } catch {
        if (active) setError('Kayıtlı cihaz verisi okunamadı.');
      }

      try {
        const rawQueue = await AsyncStorage.getItem(syncQueueKey(userId));
        if (rawQueue) {
          const parsed: unknown = JSON.parse(rawQueue);
          if (!Array.isArray(parsed) || !parsed.every(isPendingWrite)) {
            throw new Error('Invalid sync queue');
          }
          queueRef.current = parsed;
        }
        queueLoaded = true;
      } catch {
        if (active) {
          setError('Bekleyen eşitleme kuyruğu okunamadı. Yerel kayıtların korunması için eşitleme durduruldu.');
          onlineRef.current = false;
          setLoading(false);
          return;
        }
      }

      if (!active) return;
      try {
        const state = await Network.getNetworkStateAsync();
        onlineRef.current = Boolean(state.isInternetReachable ?? state.isConnected);
      } catch {
        onlineRef.current = false;
      }

      if (onlineRef.current) {
        void connectToCloud();
      } else {
        setError('Çevrimdışısın. Değişiklikler cihazda saklanıp bağlantı gelince eşitlenecek.');
        setLoading(false);
      }
    }

    void initialize();

    return () => {
      active = false;
      activeRef.current = false;
      onlineRef.current = false;
      cloudReadyRef.current = false;
      networkSubscription.remove();
      unsubscribers.forEach(unsubscribe => unsubscribe());
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, [flushQueue, uid, updateData]);

  useEffect(() => {
    if (!uid || loading) return;
    AsyncStorage.setItem(storageKey(uid), JSON.stringify(data)).catch(() => {
      setError('Değişiklikler cihaza kaydedilemedi.');
    });
  }, [data, loading, uid]);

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
      updateData(previous => ({ ...previous, transactions: [created, ...previous.transactions] }));
      enqueueWrite({
        id: createId(),
        kind: 'set',
        collection: 'transactions',
        documentId: created.id,
        data: created,
      });
    },
    [enqueueWrite, getUid, updateData],
  );

  const updateTransaction = useCallback(
    (id: string, patch: Partial<Omit<Transaction, 'id'>>) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      const current = dataRef.current.transactions.find(item => item.id === id);
      if (!current) return;
      const updated = { ...current, ...patch };
      if ('note' in patch && patch.note === undefined) delete updated.note;
      updateData(previous => ({
        ...previous,
        transactions: previous.transactions.map(item => item.id === id ? updated : item),
      }));
      enqueueWrite({
        id: createId(),
        kind: 'set',
        collection: 'transactions',
        documentId: id,
        data: updated,
      });
    },
    [enqueueWrite, getUid, updateData],
  );

  const removeTransaction = useCallback(
    (id: string) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      updateData(previous => ({
        ...previous,
        transactions: previous.transactions.filter(item => item.id !== id),
      }));
      enqueueWrite({ id: createId(), kind: 'delete', collection: 'transactions', documentId: id });
    },
    [enqueueWrite, getUid, updateData],
  );

  const restoreTransaction = useCallback(
    (transaction: Transaction) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      updateData(previous => ({
        ...previous,
        transactions: previous.transactions.some(item => item.id === transaction.id)
          ? previous.transactions
          : [transaction, ...previous.transactions],
      }));
      enqueueWrite({
        id: createId(),
        kind: 'set',
        collection: 'transactions',
        documentId: transaction.id,
        data: transaction,
      });
    },
    [enqueueWrite, getUid, updateData],
  );

  const setBudget = useCallback(
    (categoryId: string, limit: number) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      updateData(previous => ({
        ...previous,
        budgets: [
          ...previous.budgets.filter(item => item.categoryId !== categoryId),
          ...(limit > 0 ? [{ categoryId, limit }] : []),
        ],
      }));
      if (limit > 0) {
        enqueueWrite({
          id: createId(),
          kind: 'set',
          collection: 'budgets',
          documentId: categoryId,
          data: { categoryId, limit },
        });
      } else {
        enqueueWrite({ id: createId(), kind: 'delete', collection: 'budgets', documentId: categoryId });
      }
    },
    [enqueueWrite, getUid, updateData],
  );

  const addCategory = useCallback(
    (category: Omit<Category, 'id'>) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      const created = { ...category, id: 'c' + createId() };
      updateData(previous => ({ ...previous, categories: [...previous.categories, created] }));
      enqueueWrite({
        id: createId(),
        kind: 'set',
        collection: 'categories',
        documentId: created.id,
        data: created,
      });
    },
    [enqueueWrite, getUid, updateData],
  );

  const removeCategory = useCallback(
    (id: string) => {
      const ownerUid = getUid();
      if (!ownerUid) return;
      updateData(previous => ({
        ...previous,
        categories: previous.categories.filter(category => category.id !== id),
        budgets: previous.budgets.filter(budget => budget.categoryId !== id),
      }));
      enqueueWrite({ id: createId(), kind: 'delete', collection: 'categories', documentId: id });
      enqueueWrite({ id: createId(), kind: 'delete', collection: 'budgets', documentId: id });
    },
    [enqueueWrite, getUid, updateData],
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
