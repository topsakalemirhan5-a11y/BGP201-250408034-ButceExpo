import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { ThemeMode, useThemeMode } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { logoutUser } from '../services/authService';
import { RootStackParamList } from '../navigation/types';
import { useColors, Colors, FONT_SIZE, SPACING } from '../constants/theme';

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
];

export default function SettingsScreen() {
  const { mode, setMode } = useThemeMode();
  const { user } = useAuth();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);

  const confirmLogout = () => {
    Alert.alert('Çıkış yap', 'Hesabından çıkış yapılsın mı?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış yap',
        style: 'destructive',
        onPress: () => {
          logoutUser().catch(() => Alert.alert('Hata', 'Çıkış yapılamadı. Tekrar dene.'));
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <View style={{ padding: SPACING.md, gap: SPACING.md }}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Hesap</Text>
          {!!user?.displayName && <Text style={styles.value}>{user.displayName}</Text>}
          <Text style={styles.sub}>{user?.email}</Text>
          <TouchableOpacity style={styles.logoutBtn} onPress={confirmLogout}>
            <Text style={styles.logoutText}>Çıkış yap</Text>
          </TouchableOpacity>
        </View>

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

        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Rates')}>
          <Text style={styles.cardTitle}>Döviz kurları</Text>
          <Text style={styles.sub}>USD, EUR ve GBP kurlarını gör</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    card: { backgroundColor: c.card, borderRadius: 16, padding: SPACING.md, gap: 10 },
    cardTitle: { fontSize: FONT_SIZE.subtitle, fontWeight: '600', color: c.text },
    value: { fontSize: FONT_SIZE.body, color: c.text },
    sub: { fontSize: FONT_SIZE.small, color: c.sub },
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
    logoutBtn: {
      marginTop: SPACING.sm,
      padding: 12,
      borderRadius: 10,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: c.danger,
    },
    logoutText: { color: c.danger, fontWeight: '600' },
  });
