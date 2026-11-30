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
import { useColors, Colors, FONT_SIZE, SPACING } from '../constants/theme';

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
    load(false);
  }, [load]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, styles.center]} edges={['top']}>
        <ActivityIndicator size="large" color={th.primary} />
        <Text style={styles.info}>Kurlar yükleniyor...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.container, styles.center]} edges={['top']}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => load(false)}>
          <Text style={styles.retryText}>Tekrar dene</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={rates}
        keyExtractor={item => item.base}
        contentContainerStyle={{ padding: SPACING.md }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />
        }
        ListHeaderComponent={
          <View style={{ marginBottom: SPACING.md }}>
            <Text style={styles.title}>Döviz kurları</Text>
            <Text style={styles.info}>Yenilemek için aşağı çek</Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.info}>Gösterilecek kur yok</Text>}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.code}>1 {item.base}</Text>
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
    title: { fontSize: FONT_SIZE.title, fontWeight: '700', color: c.text },
    info: { fontSize: FONT_SIZE.small, color: c.sub, marginTop: SPACING.sm },
    errorText: { fontSize: FONT_SIZE.body, color: c.dangerText, textAlign: 'center' },
    retryBtn: {
      marginTop: SPACING.md,
      backgroundColor: c.primary,
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.sm,
      borderRadius: 10,
    },
    retryText: { color: c.chipTextActive, fontWeight: '600' },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      backgroundColor: c.card,
      padding: SPACING.md,
      borderRadius: 12,
      marginBottom: SPACING.sm,
    },
    code: { fontSize: FONT_SIZE.body, fontWeight: '600', color: c.text },
    value: { fontSize: FONT_SIZE.body, color: c.text },
  });