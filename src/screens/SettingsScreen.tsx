import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemeMode, useThemeMode } from '../context/ThemeContext';
import { useColors, Colors, FONT_SIZE, SPACING } from '../constants/theme';

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
];

export default function SettingsScreen() {
  const { mode, setMode } = useThemeMode();
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={{ padding: SPACING.md }}>
        <Text style={styles.title}>Ayarlar</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Görünüm</Text>
          <View style={styles.row}>
            {THEME_OPTIONS.map(option => (
              <TouchableOpacity
                key={option.value}
                onPress={() => setMode(option.value)}
                style={[styles.chip, mode === option.value && styles.chipActive]}>
                <Text style={mode === option.value ? styles.chipTextActive : styles.chipText}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    title: { fontSize: FONT_SIZE.title, fontWeight: '700', color: c.text, marginBottom: SPACING.md },
    card: { backgroundColor: c.card, borderRadius: 16, padding: SPACING.md, gap: 10 },
    cardTitle: { fontSize: FONT_SIZE.subtitle, fontWeight: '600', color: c.text },
    row: { flexDirection: 'row' },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: SPACING.sm,
      borderRadius: 20,
      backgroundColor: c.chip,
      marginRight: 6,
    },
    chipActive: { backgroundColor: c.chipActive },
    chipText: { color: c.chipText },
    chipTextActive: { color: c.chipTextActive },
  });