import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fetchRatesToTry } from '../services/api';
import { CurrencyRate } from '../types/rates';
import { formatTL } from '../utils/money';
import { useColors, Colors, FONT_SIZE, SPACING, RADIUS } from '../constants/theme';

export default function RatesScreen() {
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);

  const [rates, setRates] = useState<CurrencyRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh: boolean) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const data = await fetchRatesToTry();
      setRates(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Bilinmeyen bir hata oluştu');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, styles.center]} edges={[]}>
        <ActivityIndicator size="large" color={th.primary} />
        <Text style={styles.info}>Kurlar yükleniyor...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.container, styles.center]} edges={[]}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => load(false)}>
          <Text style={styles.retryText}>Tekrar dene</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <FlatList
        data={rates}
        keyExtractor={item => item.base}
        contentContainerStyle={{ padding: SPACING.md }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />
        }
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <Text style={styles.eyebrow}>GÜNCEL KURLAR</Text>
            <Text style={styles.title}>Döviz piyasası</Text>
            <Text style={styles.info}>Yenilemek için aşağı çek</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptySymbol}>↗</Text>
            <Text style={styles.info}>Gösterilecek kur yok</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.currencyMark}>
              <Text style={styles.currencySymbol}>
                {item.base === 'EUR' ? '€' : item.base === 'GBP' ? '£' : '$'}
              </Text>
            </View>
            <View style={styles.currencyCopy}>
              <Text style={styles.code}>{item.base}</Text>
              <Text style={styles.info}>1 {item.base} karşılığı</Text>
            </View>
            <Text style={styles.value}>{formatTL(Math.round(item.rate * 100))}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    center: { alignItems: 'center', justifyContent: 'center', padding: SPACING.lg },
    listHeader: { marginBottom: SPACING.md },
    eyebrow: { color: c.primary, fontSize: 10, letterSpacing: 1.4, fontWeight: '700' },
    title: { fontSize: 28, fontWeight: '800', color: c.text, marginTop: 4 },
    info: { fontSize: FONT_SIZE.small, color: c.sub, marginTop: SPACING.sm },
    errorText: { fontSize: FONT_SIZE.body, color: c.dangerText, textAlign: 'center', lineHeight: 22 },
    retryBtn: {
      marginTop: SPACING.md,
      backgroundColor: c.primary,
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.sm,
      borderRadius: RADIUS.sm,
    },
    retryText: { color: c.chipTextActive, fontWeight: '600' },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      padding: SPACING.md,
      borderRadius: RADIUS.md,
      marginBottom: SPACING.sm,
      borderWidth: 1,
      borderColor: c.border,
    },
    currencyMark: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft, marginRight: 12 },
    currencySymbol: { color: c.primary, fontSize: 22, fontWeight: '700' },
    currencyCopy: { flex: 1 },
    code: { fontSize: FONT_SIZE.body, fontWeight: '700', color: c.text },
    value: { fontSize: FONT_SIZE.body, color: c.text, fontWeight: '700' },
    empty: { alignItems: 'center', paddingTop: 36 },
    emptySymbol: { color: c.primary, fontSize: 32, fontWeight: '700' },
  });
