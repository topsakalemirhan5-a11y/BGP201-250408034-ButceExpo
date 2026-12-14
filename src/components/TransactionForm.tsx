import React, { useMemo, useState } from 'react';
import { Keyboard, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { subDays } from 'date-fns';
import FormField from './FormField';
import { toKurus } from '../utils/money';
import {
  parseAmount,
  validateAmount,
  validateNote,
  validateCategory,
} from '../utils/validation';
import { Category, Transaction, TransactionType } from '../types';
import { useColors, Colors, FONT_SIZE, SPACING, RADIUS } from '../constants/theme';

interface TransactionFormProps {
  categories: Category[];
  onSubmit: (transaction: Omit<Transaction, 'id'>) => void;
  initial?: Transaction;
  submitLabel?: string;
}

interface FormErrors {
  amount: string | null;
  note: string | null;
  category: string | null;
}

const NO_ERRORS: FormErrors = { amount: null, note: null, category: null };

const TYPE_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: 'expense', label: 'Gider' },
  { value: 'income', label: 'Gelir' },
];

const DAY_OPTIONS: { days: number; label: string }[] = [
  { days: 0, label: 'Bugün' },
  { days: 1, label: 'Dün' },
  { days: 2, label: '2 gün önce' },
];

export default function TransactionForm({
  categories,
  onSubmit,
  initial,
  submitLabel = 'Ekle',
}: TransactionFormProps) {
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);

  const [type, setType] = useState<TransactionType>(initial?.type ?? 'expense');
  const [amount, setAmount] = useState(initial ? String(initial.amount / 100) : '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [daysAgo, setDaysAgo] = useState(0);
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [submitted, setSubmitted] = useState(false);

  const visibleCategories = categories.filter(c => c.type === type);
  // Seçili kategori bu türe ait değilse ilk kategoriyi kullan
  const selectedId = visibleCategories.some(c => c.id === categoryId)
    ? categoryId
    : visibleCategories[0]?.id ?? '';

  const validate = (): FormErrors => ({
    amount: validateAmount(amount),
    note: validateNote(note),
    category: validateCategory(selectedId, visibleCategories.map(c => c.id)),
  });

  // Hatalar, ilk "Ekle" denemesinden sonra gösterilir ve yazdıkça güncellenir
  const errors = submitted ? validate() : NO_ERRORS;

  const handleSubmit = () => {
    setSubmitted(true);
    const result = validate();
    if (result.amount || result.note || result.category) {
      return;
    }
    Keyboard.dismiss();
    const trimmedNote = note.trim();
    onSubmit({
      type,
      amount: toKurus(parseAmount(amount)),
      categoryId: selectedId,
      ...(trimmedNote ? { note: trimmedNote } : {}),
      date: initial ? initial.date : subDays(new Date(), daysAgo).toISOString(),
    });
    if (!initial) {
      setAmount('');
      setNote('');
      setDaysAgo(0);
      setSubmitted(false);
    }
  };

  return (
    <View style={styles.form}>
      <View style={styles.heading}>
        <Text style={styles.title}>{initial ? 'İşlemi düzenle' : 'Hızlı işlem ekle'}</Text>
        <Text style={styles.caption}>Tutarı ve kategoriyi seç</Text>
      </View>
      <View style={styles.row}>
        {TYPE_OPTIONS.map(option => (
          <TouchableOpacity
            key={option.value}
            onPress={() => setType(option.value)}
            style={[styles.chip, type === option.value && styles.chipActive]}>
            <Text style={type === option.value ? styles.chipTextActive : styles.chipText}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FormField
        placeholder="Tutar (TL)"
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
        error={errors.amount}
      />

      <View style={styles.row}>
        {visibleCategories.map(c => (
          <TouchableOpacity
            key={c.id}
            onPress={() => setCategoryId(c.id)}
            style={[styles.chip, selectedId === c.id && styles.chipActive]}>
            <Text style={selectedId === c.id ? styles.chipTextActive : styles.chipText}>
              {c.icon} {c.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {!!errors.category && <Text style={styles.error}>{errors.category}</Text>}

      <FormField
        placeholder="Not (isteğe bağlı)"
        value={note}
        onChangeText={setNote}
        error={errors.note}
      />

      {!initial && (
        <View style={styles.row}>
          {DAY_OPTIONS.map(option => (
            <TouchableOpacity
              key={option.days}
              onPress={() => setDaysAgo(option.days)}
              style={[styles.chip, daysAgo === option.days && styles.chipActive]}>
              <Text style={daysAgo === option.days ? styles.chipTextActive : styles.chipText}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TouchableOpacity style={styles.submit} onPress={handleSubmit}>
        <Text style={styles.submitText}>{submitLabel}</Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    form: {
      backgroundColor: c.card,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
      gap: 14,
      borderWidth: 1,
      borderColor: c.border,
      shadowColor: c.shadow,
      shadowOpacity: 0.035,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 5 },
      elevation: 2,
    },
    heading: { gap: SPACING.xs },
    title: { color: c.text, fontSize: FONT_SIZE.subtitle, fontWeight: '700' },
    caption: { color: c.sub, fontSize: FONT_SIZE.small },
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: SPACING.sm,
      borderRadius: RADIUS.pill,
      backgroundColor: c.chip,
      marginRight: 6,
      marginBottom: 6,
    },
    chipActive: { backgroundColor: c.chipActive },
    chipText: { color: c.chipText },
    chipTextActive: { color: c.chipTextActive },
    error: { color: c.danger, fontSize: FONT_SIZE.small },
    submit: {
      backgroundColor: c.primary,
      padding: 15,
      borderRadius: RADIUS.sm + 2,
      alignItems: 'center',
      minHeight: 52,
      justifyContent: 'center',
    },
    submitText: { color: c.chipTextActive, fontWeight: '600', fontSize: FONT_SIZE.body },
  });
