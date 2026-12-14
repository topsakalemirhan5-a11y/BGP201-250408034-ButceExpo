import { mergePendingWrites, PendingWrite, SyncData } from './offlineSync';

describe('mergePendingWrites', () => {
  it('overlays queued creates, updates, and deletes without dropping remote records', () => {
    const remote: SyncData = {
      transactions: [
        {
          id: 'existing',
          type: 'expense',
          amount: 100,
          categoryId: 'food',
          date: '2026-12-01T00:00:00.000Z',
        },
        {
          id: 'to-delete',
          type: 'income',
          amount: 200,
          categoryId: 'salary',
          date: '2026-12-01T00:00:00.000Z',
        },
      ],
      categories: [],
      budgets: [{ categoryId: 'food', limit: 5000 }],
    };
    const pending: PendingWrite[] = [
      {
        id: 'write-1',
        kind: 'set',
        collection: 'transactions',
        documentId: 'existing',
        data: {
          id: 'existing',
          type: 'expense',
          amount: 300,
          categoryId: 'food',
          date: '2026-12-01T00:00:00.000Z',
        },
      },
      {
        id: 'write-2',
        kind: 'delete',
        collection: 'transactions',
        documentId: 'to-delete',
      },
      {
        id: 'write-3',
        kind: 'set',
        collection: 'budgets',
        documentId: 'food',
        data: { categoryId: 'food', limit: 9000 },
      },
    ];

    const merged = mergePendingWrites(remote, pending);

    expect(merged.transactions).toHaveLength(1);
    expect(merged.transactions[0].amount).toBe(300);
    expect(merged.budgets[0].limit).toBe(9000);
  });
});
