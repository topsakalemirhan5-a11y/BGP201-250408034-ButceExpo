import { Category } from '../types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'maas', name: 'Maaş', icon: '\u{1F4BC}', color: '#22c55e', type: 'income' },
  { id: 'market', name: 'Market', icon: '\u{1F6D2}', color: '#f97316', type: 'expense' },
  { id: 'fatura', name: 'Fatura', icon: '\u{1F4A1}', color: '#eab308', type: 'expense' },
  { id: 'ulasim', name: 'Ulaşım', icon: '\u{1F68C}', color: '#3b82f6', type: 'expense' },
  { id: 'eglence', name: 'Eğlence', icon: '\u{1F3AE}', color: '#a855f7', type: 'expense' },
];
