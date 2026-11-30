import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { fetchUsdRates, RateItem } from '../services/ratesApi';

export default function RatesScreen() {
  const [rates, setRates] = useState<RateItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState<number>(0);

  const handleRetry = useCallback(() => {
    setError(null);
    setLoading(true);
    setTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchRates() {
      try {
        const items = await fetchUsdRates();
        if (!active) return;
        setRates(items);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Veriler cekilirken beklenmeyen bir hata olustu.'
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchRates();

    return () => {
      active = false;
    };
  }, [tick]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.brand}>ButceExpo</Text>
        <Text style={styles.infoText}>Kurlar yukleniyor...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.brand}>ButceExpo</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={handleRetry}>
          <Text style={styles.retryText}>Tekrar Dene</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <FlatList
      data={rates}
      keyExtractor={(item) => item.code}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.brand}>ButceExpo</Text>
          <Text style={styles.subtitle}>Güncel Döviz Kurlari (1 USD)</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.row}>
          <Text style={styles.code}>1 USD {'->'} {item.code}</Text>
          <Text style={styles.value}>{item.rate.toFixed(2)}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  header: { marginBottom: 8 },
  brand: { fontSize: 22, fontWeight: '800', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#555' },
  infoText: { marginTop: 10, fontSize: 15 },
  errorText: { color: '#c62828', fontSize: 15, textAlign: 'center', marginBottom: 12 },
  retryButton: { backgroundColor: '#1e88e5', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  retryText: { color: '#fff', fontWeight: '600' },
  list: { padding: 16, gap: 10 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
  },
  code: { fontSize: 16, fontWeight: '600' },
  value: { fontSize: 16, fontWeight: '700' },
});