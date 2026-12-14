import React, { useMemo } from 'react';
import {
  Alert,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { useBudget } from '../context/BudgetContext';
import TransactionForm from '../components/TransactionForm';
import { monthlySummary } from '../utils/stats';
import { formatTL } from '../utils/money';
import { useColors, Colors, FONT_SIZE, SPACING, RADIUS } from '../constants/theme';

export default function DashboardScreen() {
  const { transactions, categories, addTransaction, restoreTransaction, removeTransaction, error } = useBudget();
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);

  const summary = useMemo(
    () => monthlySummary(transactions, new Date()),
    [transactions],
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={{ padding: SPACING.md, paddingBottom: SPACING.xl }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag">
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>KİŞİSEL FİNANS</Text>
              <Text style={styles.greeting}>Merhaba 👋</Text>
            </View>
            <View style={styles.monthBadge}>
              <Text style={styles.month}>{format(new Date(), 'MMMM yyyy', { locale: tr })}</Text>
            </View>
          </View>
          {!!error && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.card}>
            <Text style={styles.label}>AYLIK NET BAKİYE</Text>
            <Text style={styles.balance}>{formatTL(summary.balance)}</Text>
            <View style={styles.row}>
              <View style={styles.balanceMetric}>
                <Text style={styles.label}>Gelir</Text>
                <Text style={[styles.sub, { color: th.income }]}>{formatTL(summary.income)}</Text>
              </View>
              <View style={styles.balanceMetric}>
                <Text style={styles.label}>Gider</Text>
                <Text style={[styles.sub, { color: th.expense }]}>{formatTL(summary.expense)}</Text>
              </View>
            </View>
          </View>

          <TransactionForm categories={categories} onSubmit={addTransaction} />

          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.section}>Son işlemler</Text>
              <Text style={styles.sectionHint}>En son kaydettiklerin</Text>
            </View>
          </View>
          {transactions.length === 0 && (
            <Text style={styles.hint}>Henüz işlem yok. Yukarıdan ilk işlemini ekle.</Text>
          )}
          {transactions.slice(0, 10).map(t => {
            const cat = categories.find(c => c.id === t.categoryId);
            return (
              <TouchableOpacity
                key={t.id}
                style={styles.item}
                onLongPress={() =>
                  Alert.alert('İşlemi sil', 'Bu işlem kalıcı olarak silinsin mi?', [
                    { text: 'Vazgeç', style: 'cancel' },
                    {
                      text: 'Sil',
                      style: 'destructive',
                      onPress: () => {
                        removeTransaction(t.id);
                        setTimeout(() => {
                          Alert.alert(
                            'İşlem silindi',
                            'Bu işlemi geri almak ister misin?',
                            [
                              { text: 'Kapat', style: 'cancel' },
                              {
                                text: 'Geri al',
                                onPress: () => restoreTransaction(t),
                              },
                            ],
                          );
                        }, 250);
                      },
                    },
                  ])
                }>
                <View style={{ flex: 1 }}>
                  <View style={styles.itemMain}>
                    <View style={styles.itemIcon}>
                      <Text style={styles.itemEmoji}>{cat?.icon ?? '•'}</Text>
                    </View>
                    <View style={styles.itemCopy}>
                      <Text style={styles.itemTitle}>{cat?.name ?? 'Diğer'}</Text>
                      <Text style={styles.note}>
                        {t.note || format(new Date(t.date), 'd MMM', { locale: tr })}
                      </Text>
                    </View>
                  </View>
                </View>
                <Text style={[styles.amount, { color: t.type === 'income' ? th.income : th.expense }]}>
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    keyboardAvoiding: { flex: 1 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
    eyebrow: { fontSize: 10, letterSpacing: 1.4, fontWeight: '700', color: c.primary },
    greeting: { fontSize: 26, fontWeight: '800', color: c.text, marginTop: 2 },
    monthBadge: { backgroundColor: c.card, borderRadius: RADIUS.pill, paddingHorizontal: 13, paddingVertical: 9, borderWidth: 1, borderColor: c.border },
    month: { fontSize: FONT_SIZE.small, fontWeight: '600', color: c.sub, textTransform: 'capitalize' },
    errorBanner: { backgroundColor: c.dangerBg, borderRadius: RADIUS.sm, padding: 12, marginBottom: SPACING.sm },
    errorText: { color: c.dangerText, fontSize: FONT_SIZE.small },
    card: {
      backgroundColor: c.hero,
      borderRadius: RADIUS.lg,
      padding: SPACING.lg,
      marginBottom: SPACING.md,
      shadowColor: c.shadow,
      shadowOpacity: 0.13,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
      elevation: 5,
    },
    label: { color: c.heroSub, fontSize: FONT_SIZE.small, fontWeight: '600' },
    balance: { color: c.heroText, fontSize: FONT_SIZE.display, fontWeight: '800', marginVertical: SPACING.sm },
    row: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
    balanceMetric: { flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: RADIUS.sm, padding: 12, gap: 5 },
    sub: { fontSize: FONT_SIZE.body, fontWeight: '700' },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: SPACING.md, marginBottom: SPACING.sm },
    section: { fontSize: FONT_SIZE.subtitle, fontWeight: '700', color: c.text },
    sectionHint: { fontSize: FONT_SIZE.small, color: c.sub, marginTop: 3 },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      padding: 12,
      borderRadius: RADIUS.md,
      marginBottom: SPACING.sm,
      borderWidth: 1,
      borderColor: c.border,
    },
    itemMain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    itemIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    itemEmoji: { fontSize: 20 },
    itemCopy: { flex: 1, gap: 3 },
    itemTitle: { fontSize: FONT_SIZE.body, fontWeight: '600', color: c.text },
    note: { color: c.sub, fontSize: FONT_SIZE.small },
    amount: { fontWeight: '700', fontSize: FONT_SIZE.small },
    hint: { textAlign: 'center', color: c.muted, fontSize: FONT_SIZE.small, marginVertical: SPACING.sm },
  });
