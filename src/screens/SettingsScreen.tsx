import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { ThemeMode, useThemeMode } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { logoutUser } from '../services/authService';
import { RootStackParamList } from '../navigation/types';
import { useColors, Colors, FONT_SIZE, SPACING, RADIUS } from '../constants/theme';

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
  const accountInitial = (user?.displayName || user?.email || 'B').charAt(0).toUpperCase();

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
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>KİŞİSELLEŞTİR</Text>
        <Text style={styles.pageTitle}>Ayarlar</Text>
        <View style={styles.card}>
          <View style={styles.accountRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{accountInitial}</Text>
            </View>
            <View style={styles.accountCopy}>
              <Text style={styles.cardTitle}>Hesap</Text>
              {!!user?.displayName && <Text style={styles.value}>{user.displayName}</Text>}
              <Text style={styles.sub}>{user?.email}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={confirmLogout}>
            <Text style={styles.logoutText}>Çıkış yap</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Görünüm</Text>
          <Text style={styles.sub}>Uygulamanın renk düzenini seç</Text>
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

        <TouchableOpacity style={[styles.card, styles.linkCard]} onPress={() => navigation.navigate('Rates')}>
          <View style={styles.ratesIcon}>
            <Text style={styles.ratesIconText}>↗</Text>
          </View>
          <View style={styles.accountCopy}>
            <Text style={styles.cardTitle}>Döviz kurları</Text>
            <Text style={styles.sub}>USD, EUR ve GBP kurlarını görüntüle</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
        <Text style={styles.footer}>Bütçe Takip · Finansal kontrol sende</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    scroll: { flex: 1 },
    content: { flexGrow: 1, padding: SPACING.md, gap: SPACING.md, paddingBottom: SPACING.xl },
    eyebrow: { color: c.primary, fontSize: 10, letterSpacing: 1.4, fontWeight: '700' },
    pageTitle: { color: c.text, fontSize: 28, fontWeight: '800', marginTop: 2, marginBottom: 2 },
    card: {
      backgroundColor: c.card,
      borderRadius: RADIUS.md,
      padding: SPACING.md,
      gap: 12,
      borderWidth: 1,
      borderColor: c.border,
    },
    accountRow: { flexDirection: 'row', alignItems: 'center', gap: 13 },
    accountCopy: { flex: 1, gap: 3 },
    avatar: { width: 52, height: 52, borderRadius: 18, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    avatarText: { color: c.primary, fontSize: 22, fontWeight: '800' },
    cardTitle: { fontSize: FONT_SIZE.body, fontWeight: '700', color: c.text },
    value: { fontSize: FONT_SIZE.body, color: c.text, fontWeight: '600' },
    sub: { fontSize: FONT_SIZE.small, color: c.sub },
    row: { flexDirection: 'row', gap: 6 },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: SPACING.sm,
      borderRadius: RADIUS.pill,
      backgroundColor: c.chip,
    },
    chipActive: { backgroundColor: c.primary },
    chipText: { color: c.chipText },
    chipTextActive: { color: c.chipTextActive },
    logoutBtn: {
      marginTop: 2,
      padding: 13,
      borderRadius: RADIUS.sm,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: c.dangerBg,
      backgroundColor: c.dangerBg,
    },
    logoutText: { color: c.dangerText, fontWeight: '700' },
    linkCard: { flexDirection: 'row', alignItems: 'center' },
    ratesIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    ratesIconText: { color: c.primary, fontSize: 22, fontWeight: '700' },
    chevron: { color: c.muted, fontSize: 28 },
    footer: { color: c.muted, textAlign: 'center', fontSize: 11, marginTop: 4 },
  });
