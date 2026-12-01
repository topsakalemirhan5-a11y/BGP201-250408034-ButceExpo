import { isSameMonth } from 'date-fns';
import { formatTL, toKurus } from './money';
import { monthlySummary, spentByCategory } from './stats';
import {
  validateAmount,
  validateCategory,
  validateEmail,
  validateNote,
  validatePassword,
  validatePasswordConfirm,
  parseAmount,
} from './validation';
import { Transaction } from '../types';

describe('money utilities', () => {
  test('parses Turkish decimal amounts and converts to kuruş', () => {
    expect(parseAmount('125,50')).toBe(125.5);
    expect(toKurus(parseAmount('125,50'))).toBe(12550);
  });

  test('formats kuruş as Turkish Lira', () => {
    expect(formatTL(12550)).toContain('125');
  });
});

describe('validation', () => {
  test('rejects invalid amounts', () => {
    expect(validateAmount('')).not.toBeNull();
    expect(validateAmount('-10')).not.toBeNull();
    expect(validateAmount('125.999')).not.toBeNull();
  });

  test('accepts valid amount and category', () => {
    expect(validateAmount('125,50')).toBeNull();
    expect(validateCategory('market', ['market', 'salary'])).toBeNull();
  });

  test('validates note and authentication fields', () => {
    expect(validateNote('a'.repeat(61))).not.toBeNull();
    expect(validateEmail('gecersiz')).not.toBeNull();
    expect(validatePassword('123')).not.toBeNull();
    expect(validatePasswordConfirm('123456', '654321')).not.toBeNull();
  });
});

describe('monthly statistics', () => {
  const month = new Date('2026-12-01T12:00:00.000Z');
  const transactions: Transaction[] = [
    { id: '1', type: 'income', amount: 100000, categoryId: 'salary', date: month.toISOString() },
    { id: '2', type: 'expense', amount: 25000, categoryId: 'market', date: month.toISOString() },
    { id: '3', type: 'expense', amount: 10000, categoryId: 'market', date: '2026-11-01T12:00:00.000Z' },
  ];

  test('calculates the current month summary', () => {
    expect(monthlySummary(transactions, month)).toEqual({
      income: 100000,
      expense: 25000,
      balance: 75000,
    });
  });

  test('groups expenses by category for the month', () => {
    expect(spentByCategory(transactions, month)).toEqual({ market: 25000 });
  });

  test('uses date-fns month comparison for the same month', () => {
    expect(isSameMonth(new Date('2026-12-31T12:00:00Z'), month)).toBe(true);
  });
});
