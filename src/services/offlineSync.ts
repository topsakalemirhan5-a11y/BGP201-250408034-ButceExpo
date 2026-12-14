import { Budget, Category, Transaction } from '../types';

export interface SyncData {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
}

type SetWrite =
  | {
      id: string;
      kind: 'set';
      collection: 'transactions';
      documentId: string;
      data: Transaction;
    }
  | {
      id: string;
      kind: 'set';
      collection: 'categories';
      documentId: string;
      data: Category;
    }
  | {
      id: string;
      kind: 'set';
      collection: 'budgets';
      documentId: string;
      data: Budget;
    };

type DeleteWrite = {
  id: string;
  kind: 'delete';
  collection: keyof SyncData;
  documentId: string;
};

export type PendingWrite = SetWrite | DeleteWrite;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isPendingWrite(value: unknown): value is PendingWrite {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.documentId !== 'string') {
    return false;
  }

  if (!['transactions', 'categories', 'budgets'].includes(String(value.collection))) {
    return false;
  }

  if (value.kind === 'delete') return true;
  if (value.kind !== 'set' || !isRecord(value.data)) return false;

  switch (value.collection) {
    case 'transactions':
      return typeof value.data.id === 'string';
    case 'categories':
      return typeof value.data.id === 'string';
    case 'budgets':
      return typeof value.data.categoryId === 'string';
    default:
      return false;
  }
}

export function mergePendingWrites(
  remote: SyncData,
  pending: PendingWrite[],
): SyncData {
  const transactions = new Map(remote.transactions.map(item => [item.id, item]));
  const categories = new Map(remote.categories.map(item => [item.id, item]));
  const budgets = new Map(remote.budgets.map(item => [item.categoryId, item]));

  pending.forEach(write => {
    switch (write.collection) {
      case 'transactions':
        if (write.kind === 'delete') transactions.delete(write.documentId);
        else transactions.set(write.documentId, write.data);
        break;
      case 'categories':
        if (write.kind === 'delete') categories.delete(write.documentId);
        else categories.set(write.documentId, write.data);
        break;
      case 'budgets':
        if (write.kind === 'delete') budgets.delete(write.documentId);
        else budgets.set(write.documentId, write.data);
        break;
    }
  });

  return {
    transactions: [...transactions.values()],
    categories: [...categories.values()],
    budgets: [...budgets.values()],
  };
}
