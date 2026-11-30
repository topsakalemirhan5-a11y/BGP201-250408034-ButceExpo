import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { useBudgetStore } from '../store/useBudgetStore';
import TransactionForm from '../components/TransactionForm';
import { monthlySummary } from '../utils/stats';
import { formatTL } from '../utils/money';
import { useColors, Colors, FONT_SIZE, SPACING } from '../constants/theme';

export default function DashboardScreen() {
  const { transactions, categories, addTransaction, removeTransaction } = useBudgetStore();
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);

  const summary = useMemo(
    () => monthlySummary(transactions, new Date()),
    [transactions],
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: SPACING.md }}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.month}>{format(new Date(), 'MM.yyyy')}</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Kalan</Text>
          <Text style={styles.balance}>{formatTL(summary.balance)}</Text>
          <View style={styles.row}>
            <View>
              <Text style={styles.label}>Gelir</Text>
              <Text style={[styles.sub, { color: th.income }]}>{formatTL(summary.income)}</Text>
            </View>
            <View>
              <Text style={styles.label}>Gider</Text>
              <Text style={[styles.sub, { color: th.expense }]}>{formatTL(summary.expense)}</Text>
            </View>
          </View>
        </View>

        <TransactionForm categories={categories} onSubmit={addTransaction} />

        <Text style={styles.section}>Son işlemler</Text>
        {transactions.length === 0 && (
          <Text style={styles.hint}>Henüz işlem yok. Yukarıdan ilk işlemini ekle.</Text>
        )}
        {transactions.slice(0, 10).map(t => {
          const cat = categories.find(c => c.id === t.categoryId);
          return (
            <TouchableOpacity
              key={t.id}
              style={styles.item}
              onLongPress={() => removeTransaction(t.id)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>
                  {cat?.icon} {cat?.name}
                </Text>
                {!!t.note && <Text style={styles.note}>{t.note}</Text>}
              </View>
              <Text style={{ color: t.type === 'income' ? th.income : th.expense }}>
                {t.type === 'income' ? '+' : '-'}
                {formatTL(t.amount)}
              </Text>
            </TouchableOpacity>
          );
        })}
        {transactions.length > 0 && (
          <Text style={styles.hint}>Silmek için işleme uzun bas</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    month: { fontSize: FONT_SIZE.body, color: c.sub, marginBottom: SPACING.sm },
    card: { backgroundColor: c.hero, borderRadius: 16, padding: 20, marginBottom: SPACING.md },
    label: { color: c.heroSub, fontSize: FONT_SIZE.small },
    balance: { color: c.heroText, fontSize: 32, fontWeight: '700', marginVertical: SPACING.sm },
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.sm },
    sub: { fontSize: FONT_SIZE.subtitle, fontWeight: '600' },
    section: { fontSize: FONT_SIZE.subtitle, fontWeight: '600', marginTop: 20, marginBottom: SPACING.sm, color: c.text },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      padding: 14,
      borderRadius: 12,
      marginBottom: SPACING.sm,
    },
    itemTitle: { fontSize: FONT_SIZE.body, color: c.text },
    note: { color: c.muted, fontSize: FONT_SIZE.small },
    hint: { textAlign: 'center', color: c.muted, fontSize: FONT_SIZE.small, marginVertical: SPACING.sm },
  });