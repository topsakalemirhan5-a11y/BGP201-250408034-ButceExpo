import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, SectionList, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { useBudget } from '../context/BudgetContext';
import FormField from '../components/FormField';
import { formatTL } from '../utils/money';
import { Transaction, TransactionType } from '../types';
import { RootStackParamList } from '../navigation/types';
import { useColors, Colors, FONT_SIZE, SPACING } from '../constants/theme';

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
    <SafeAreaView style={styles.container} edges={[]}>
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
              <Text style={typeFilter === option.value ? styles.chipTextActive : styles.chipText}>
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
                <Text style={categoryFilter === c.id ? styles.chipTextActive : styles.chipText}>
                  {c.icon} {c.name}
                </Text>
              </TouchableOpacity>
            ))}
        </ScrollView>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={t => t.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: SPACING.md, paddingTop: 4 }}
        ListEmptyComponent={<Text style={styles.empty}>Gösterilecek işlem yok</Text>}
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
              onPress={() => navigation.navigate('TransactionForm', { transactionId: item.id })}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>
                  {category?.icon} {category?.name}
                </Text>
                {!!item.note && <Text style={styles.note}>{item.note}</Text>}
              </View>
              <Text style={{ color: item.type === 'income' ? th.income : th.expense, fontWeight: '600' }}>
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
    top: { padding: SPACING.md, paddingBottom: SPACING.sm, gap: SPACING.sm },
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: SPACING.sm,
      borderRadius: 20,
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
      paddingVertical: SPACING.sm,
      backgroundColor: c.bg,
    },
    sectionTitle: { color: c.sub, fontSize: FONT_SIZE.small, fontWeight: '600' },
    sectionTotal: { color: c.sub, fontSize: FONT_SIZE.small },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      padding: 14,
      borderRadius: 12,
      marginBottom: SPACING.sm,
    },
    itemTitle: { fontSize: FONT_SIZE.body, color: c.text },
    note: { color: c.muted, fontSize: FONT_SIZE.small, marginTop: 2 },
    empty: { textAlign: 'center', color: c.muted, marginTop: 40 },
  });
