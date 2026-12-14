import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SectionList,
  TouchableOpacity,
  ScrollView,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { useBudget } from '../context/BudgetContext';
import FormField from '../components/FormField';
import { formatTL } from '../utils/money';
import { Transaction, TransactionType } from '../types';
import { RootStackParamList } from '../navigation/types';
import { useColors, Colors, FONT_SIZE, SPACING, RADIUS } from '../constants/theme';

type TypeFilter = 'all' | TransactionType;

const TYPE_FILTERS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Hepsi' },
  { value: 'expense', label: 'Gider' },
  { value: 'income', label: 'Gelir' },
];

interface DayGroup {
  title: string;
  total: number;
  data: Transaction[];
}

export default function TransactionsScreen() {
  const { transactions, categories } = useBudget();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = transactions
      .filter(t => typeFilter === 'all' || t.type === typeFilter)
      .filter(t => !categoryFilter || t.categoryId === categoryFilter)
      .filter(t => {
        if (!q) {
          return true;
        }
        const category = categories.find(c => c.id === t.categoryId);
        return (
          (t.note ?? '').toLowerCase().includes(q) ||
          (category?.name ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // İşlemleri güne göre grupla
    const groups: DayGroup[] = [];
    filtered.forEach(t => {
      const title = format(new Date(t.date), 'd MMMM yyyy, EEEE', { locale: tr });
      let group = groups.find(g => g.title === title);
      if (!group) {
        group = { title, total: 0, data: [] };
        groups.push(group);
      }
      group.data.push(t);
      group.total += t.type === 'income' ? t.amount : -t.amount;
    });
    return groups;
  }, [transactions, categories, query, typeFilter, categoryFilter]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <SectionList
        style={styles.list}
        sections={sections}
        keyExtractor={t => t.id}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <View style={styles.pageHeader}>
              <Text style={styles.eyebrow}>HESAP HAREKETLERİ</Text>
              <Text style={styles.pageTitle}>İşlemler</Text>
              <Text style={styles.pageSubtitle}>{transactions.length} kayıtlı işlem</Text>
            </View>
            <View style={styles.top}>
              <FormField
                placeholder="Ara (kategori veya not)"
                value={query}
                onChangeText={setQuery}
              />

              <View style={styles.row}>
                {TYPE_FILTERS.map(option => (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => {
                      setTypeFilter(option.value);
                      setCategoryFilter(null);
                    }}
                    style={[styles.chip, typeFilter === option.value && styles.chipActive]}>
                    <Text
                      style={
                        typeFilter === option.value ? styles.chipTextActive : styles.chipText
                      }>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <TouchableOpacity
                  onPress={() => setCategoryFilter(null)}
                  style={[styles.chip, !categoryFilter && styles.chipActive]}>
                  <Text style={!categoryFilter ? styles.chipTextActive : styles.chipText}>
                    Tüm kategoriler
                  </Text>
                </TouchableOpacity>
                {categories
                  .filter(c => typeFilter === 'all' || c.type === typeFilter)
                  .map(c => (
                    <TouchableOpacity
                      key={c.id}
                      onPress={() => setCategoryFilter(c.id)}
                      style={[styles.chip, categoryFilter === c.id && styles.chipActive]}>
                      <Text
                        style={
                          categoryFilter === c.id ? styles.chipTextActive : styles.chipText
                        }>
                        {c.icon} {c.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
              </ScrollView>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>⌕</Text>
            <Text style={styles.emptyTitle}>İşlem bulunamadı</Text>
            <Text style={styles.empty}>Aramanı veya filtrelerini değiştirebilirsin.</Text>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.sectionTotal}>
              {section.total >= 0 ? '+' : '-'}
              {formatTL(Math.abs(section.total))}
            </Text>
          </View>
        )}
        renderItem={({ item }) => {
          const category = categories.find(c => c.id === item.categoryId);
          return (
            <TouchableOpacity
              style={styles.item}
              onPress={() => {
                Keyboard.dismiss();
                navigation.navigate('TransactionForm', { transactionId: item.id });
              }}>
              <View
                style={[
                  styles.itemIcon,
                  { backgroundColor: category?.color ? `${category.color}20` : th.primarySoft },
                ]}>
                <Text style={styles.itemEmoji}>{category?.icon ?? '•'}</Text>
              </View>
              <View style={styles.itemCopy}>
                <Text style={styles.itemTitle}>{category?.name ?? 'Diğer'}</Text>
                <Text style={styles.note}>
                  {item.note || format(new Date(item.date), 'HH:mm')}
                </Text>
              </View>
              <Text style={[styles.amount, { color: item.type === 'income' ? th.income : th.expense }]}>
                {item.type === 'income' ? '+' : '-'}
                {formatTL(item.amount)}
              </Text>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    list: { flex: 1 },
    listContent: {
      flexGrow: 1,
      paddingHorizontal: SPACING.md,
      paddingTop: 4,
      paddingBottom: SPACING.xl,
    },
    pageHeader: { paddingTop: SPACING.md, paddingBottom: SPACING.sm },
    eyebrow: { color: c.primary, fontSize: 10, letterSpacing: 1.4, fontWeight: '700' },
    pageTitle: { color: c.text, fontSize: 28, fontWeight: '800', marginTop: 4 },
    pageSubtitle: { color: c.sub, fontSize: FONT_SIZE.small, marginTop: 3 },
    top: { paddingTop: SPACING.sm, paddingBottom: SPACING.sm, gap: SPACING.sm },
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
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingTop: SPACING.md,
      paddingBottom: SPACING.sm,
      backgroundColor: c.bg,
    },
    sectionTitle: { color: c.text, fontSize: FONT_SIZE.small, fontWeight: '700', textTransform: 'capitalize' },
    sectionTotal: { color: c.sub, fontSize: FONT_SIZE.small, fontWeight: '600' },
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
    itemIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    itemEmoji: { fontSize: 20 },
    itemCopy: { flex: 1, gap: 3 },
    itemTitle: { fontSize: FONT_SIZE.body, color: c.text, fontWeight: '600' },
    note: { color: c.sub, fontSize: FONT_SIZE.small },
    amount: { fontWeight: '700', fontSize: FONT_SIZE.small },
    emptyState: { alignItems: 'center', paddingTop: 44, paddingHorizontal: 24 },
    emptyIcon: { fontSize: 36, color: c.primary, marginBottom: 8 },
    emptyTitle: { color: c.text, fontSize: FONT_SIZE.subtitle, fontWeight: '700' },
    empty: { textAlign: 'center', color: c.sub, marginTop: 6, fontSize: FONT_SIZE.small },
  });
