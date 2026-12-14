import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBudget } from '../context/BudgetContext';
import { spentByCategory } from '../utils/stats';
import { formatTL, toKurus } from '../utils/money';
import { Category } from '../types';
import { useColors, Colors, FONT_SIZE, SPACING, RADIUS } from '../constants/theme';

const palette = ['#ef4444', '#f97316', '#eab308', '#06b6d4', '#14b8a6', '#3b82f6', '#a855f7', '#ec4899'];

export default function BudgetsScreen() {
  const { transactions, categories, budgets, setBudget, addCategory, removeCategory } =
    useBudget();
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);

  const [editing, setEditing] = useState<Category | null>(null);
  const [limitText, setLimitText] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('🏷️');
  const [newType, setNewType] = useState<'expense' | 'income'>('expense');

  const spent = useMemo(
    () => spentByCategory(transactions, new Date()),
    [transactions],
  );

  const expenseCats = categories.filter(c => c.type === 'expense');
  const limitOf = (id: string) => budgets.find(b => b.categoryId === id)?.limit ?? 0;

  const withLimit = expenseCats.filter(c => limitOf(c.id) > 0);
  const totalLimit = withLimit.reduce((a, c) => a + limitOf(c.id), 0);
  const totalSpent = withLimit.reduce((a, c) => a + (spent[c.id] ?? 0), 0);
  const exceeded = withLimit.filter(c => (spent[c.id] ?? 0) > limitOf(c.id));

  const openEdit = (c: Category) => {
    setEditing(c);
    const l = limitOf(c.id);
    setLimitText(l > 0 ? (l / 100).toString() : '');
  };

  const save = () => {
    if (!editing) return;
    const v = parseFloat(limitText.replace(',', '.'));
    setBudget(editing.id, v > 0 ? toKurus(v) : 0);
    Keyboard.dismiss();
    setEditing(null);
  };

  const createCategory = () => {
    const name = newName.trim();
    if (!name) return;
    Keyboard.dismiss();
    addCategory({
      name,
      icon: newIcon.trim() || '🏷️',
      type: newType,
      color: palette[Math.floor(Math.random() * palette.length)],
    });
    setNewName('');
    setNewIcon('🏷️');
    setAddOpen(false);
  };

  const confirmRemove = (c: Category) => {
    if (transactions.some(t => t.categoryId === c.id)) {
      Alert.alert(
        'Silinemez',
        'Bu kategoride işlem var. Önce o işlemleri sil veya başka kategoriye taşı.',
      );
      return;
    }
    Alert.alert('Kategoriyi sil', `${c.name} silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => removeCategory(c.id) },
    ]);
  };

  const colorFor = (pct: number) =>
    pct >= 1 ? th.expense : pct >= 0.8 ? '#e5a83b' : th.income;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>PLANLA VE TAKİP ET</Text>
        <Text style={styles.title}>Bütçelerim</Text>
        <Text style={styles.subtitle}>Kategorilerine limit koy, kontrol sende olsun.</Text>

        {exceeded.length > 0 && (
          <View style={styles.warning}>
            <Text style={styles.warningText}>
              ⚠️ Limit aşıldı · {exceeded.map(c => c.name).join(', ')}
            </Text>
          </View>
        )}

        <View style={styles.summary}>
          <View style={styles.summaryTop}>
            <View>
              <Text style={styles.sumLabel}>AYLIK LİMİT KULLANIMI</Text>
              <Text style={styles.sumValue}>{formatTL(totalSpent)}</Text>
            </View>
            <View style={styles.summaryBadge}>
              <Text style={styles.summaryBadgeText}>{withLimit.length} limit</Text>
            </View>
          </View>
          <View style={styles.summaryTrack}>
            <View
              style={[
                styles.summaryFill,
                { width: `${totalLimit > 0 ? Math.min(totalSpent / totalLimit, 1) * 100 : 0}%` },
              ]}
            />
          </View>
          <Text style={styles.sumLabel}>
            {totalLimit > 0
              ? totalLimit - totalSpent >= 0
                ? `${formatTL(totalLimit - totalSpent)} kullanılabilir`
                : `${formatTL(totalSpent - totalLimit)} limit aşımı`
              : 'Başlamak için bir kategoriye limit ekle'}
          </Text>
        </View>

        {expenseCats.map(c => {
          const limit = limitOf(c.id);
          const s = spent[c.id] ?? 0;
          const pct = limit > 0 ? s / limit : 0;
          return (
            <TouchableOpacity
              key={c.id}
              style={styles.card}
              onPress={() => openEdit(c)}
              onLongPress={() => confirmRemove(c)}>
              <View style={styles.cardTop}>
                <View style={styles.categoryName}>
                  <View style={styles.categoryIcon}>
                    <Text style={styles.categoryEmoji}>{c.icon}</Text>
                  </View>
                  <Text style={styles.cardTitle}>{c.name}</Text>
                </View>
                <Text style={styles.cardSub}>
                  {limit > 0 ? `${formatTL(s)} / ${formatTL(limit)}` : 'Limit yok · dokun'}
                </Text>
              </View>
              {limit > 0 && (
                <>
                  <View style={styles.track}>
                    <View
                      style={[
                        styles.fill,
                        {
                          width: `${Math.min(pct, 1) * 100}%`,
                          backgroundColor: colorFor(pct),
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.pct, { color: colorFor(pct) }]}>
                    %{Math.round(pct * 100)}
                  </Text>
                </>
              )}
              {limit === 0 && s > 0 && (
                <Text style={styles.cardSub}>Bu ay harcanan: {formatTL(s)}</Text>
              )}
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity style={styles.addCatBtn} onPress={() => setAddOpen(true)}>
          <Text style={styles.addIcon}>＋</Text>
          <Text style={styles.addCatText}>Yeni kategori ekle</Text>
        </TouchableOpacity>
        <Text style={styles.hint}>Silmek için kategoriye uzun bas</Text>
      </ScrollView>

      <Modal
        visible={!!editing}
        transparent
        animationType="slide"
        onRequestClose={() => {
          Keyboard.dismiss();
          setEditing(null);
        }}>
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>
              {editing?.icon} {editing?.name} için aylık limit
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Limit (TL), boş bırakırsan kaldırılır"
              placeholderTextColor={th.muted}
              keyboardType="decimal-pad"
              returnKeyType="done"
              value={limitText}
              onChangeText={setLimitText}
              onSubmitEditing={() => Keyboard.dismiss()}
            />
            <View style={styles.actions}>
              <TouchableOpacity
                onPress={() => {
                  Keyboard.dismiss();
                  setEditing(null);
                }}
                style={[styles.btn, { backgroundColor: th.chip }]}>
                <Text style={[styles.btnText, { color: th.chipText }]}>Vazgeç</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={save}
                style={[styles.btn, { backgroundColor: th.primary }]}>
                <Text style={styles.btnText}>Kaydet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={addOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          Keyboard.dismiss();
          setAddOpen(false);
        }}>
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag">
            <View style={styles.sheet}>
              <Text style={styles.sheetTitle}>Yeni kategori</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  style={[styles.input, { width: 64, textAlign: 'center' }]}
                  value={newIcon}
                  onChangeText={setNewIcon}
                  maxLength={2}
                  returnKeyType="done"
                  onSubmitEditing={() => Keyboard.dismiss()}
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Kategori adı"
                  placeholderTextColor={th.muted}
                  value={newName}
                  onChangeText={setNewName}
                  returnKeyType="done"
                  onSubmitEditing={() => Keyboard.dismiss()}
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(['expense', 'income'] as const).map(t => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setNewType(t)}
                    style={[styles.typeChip, newType === t && { backgroundColor: th.chipActive }]}>
                    <Text style={{ color: newType === t ? th.chipTextActive : th.chipText }}>
                      {t === 'expense' ? 'Gider' : 'Gelir'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.actions}>
                <TouchableOpacity
                  onPress={() => {
                    Keyboard.dismiss();
                    setAddOpen(false);
                  }}
                  style={[styles.btn, { backgroundColor: th.chip }]}>
                  <Text style={[styles.btnText, { color: th.chipText }]}>Vazgeç</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={createCategory}
                  style={[styles.btn, { backgroundColor: th.primary }]}>
                  <Text style={styles.btnText}>Ekle</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    eyebrow: { color: c.primary, fontSize: 10, letterSpacing: 1.4, fontWeight: '700', marginBottom: 4 },
    title: { fontSize: 28, fontWeight: '800', marginBottom: 4, color: c.text },
    subtitle: { fontSize: FONT_SIZE.small, color: c.sub, marginBottom: SPACING.md },
    warning: { backgroundColor: c.dangerBg, padding: 14, borderRadius: RADIUS.sm, marginBottom: 12 },
    warningText: { color: c.dangerText, fontWeight: '600' },
    summary: { backgroundColor: c.hero, borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md, gap: 12 },
    summaryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    sumLabel: { color: c.heroSub, fontSize: 10, letterSpacing: 1.1, fontWeight: '700' },
    sumValue: { color: c.heroText, fontSize: 28, fontWeight: '800', marginTop: 5 },
    summaryBadge: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 7 },
    summaryBadgeText: { color: c.heroText, fontSize: FONT_SIZE.small, fontWeight: '600' },
    summaryTrack: { height: 8, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: RADIUS.pill, overflow: 'hidden' },
    summaryFill: { height: 8, backgroundColor: c.income, borderRadius: RADIUS.pill },
    card: {
      backgroundColor: c.card,
      borderRadius: RADIUS.md,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: c.border,
    },
    cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 },
    categoryName: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
    categoryIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
    categoryEmoji: { fontSize: 19 },
    cardTitle: { flex: 1, fontSize: FONT_SIZE.body, fontWeight: '700', color: c.text },
    cardSub: { color: c.sub, fontSize: FONT_SIZE.small, textAlign: 'right' },
    track: { height: 7, backgroundColor: c.border, borderRadius: RADIUS.pill, overflow: 'hidden' },
    fill: { height: 7, borderRadius: RADIUS.pill },
    pct: { marginTop: 7, fontSize: FONT_SIZE.small, fontWeight: '700' },
    addCatBtn: {
      backgroundColor: c.primarySoft,
      borderRadius: RADIUS.md,
      padding: 15,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginTop: 4,
    },
    addIcon: { color: c.primary, fontSize: 19, fontWeight: '700' },
    addCatText: { color: c.primary, fontWeight: '700', fontSize: FONT_SIZE.body },
    hint: { textAlign: 'center', color: c.muted, fontSize: FONT_SIZE.small, marginTop: 8 },
    typeChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADIUS.pill, backgroundColor: c.chip },
    backdrop: { flex: 1, backgroundColor: c.overlay, justifyContent: 'flex-end' },
    modalScroll: { flex: 1 },
    modalScrollContent: { flexGrow: 1, justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: c.card,
      padding: 20,
      borderTopLeftRadius: RADIUS.lg,
      borderTopRightRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: c.border,
      gap: 12,
    },
    sheetTitle: { fontSize: 17, fontWeight: '700', color: c.text },
    input: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: RADIUS.sm,
      padding: 13,
      fontSize: 16,
      color: c.text,
      backgroundColor: c.input,
    },
    actions: { flexDirection: 'row', gap: 8 },
    btn: { flex: 1, padding: 14, borderRadius: RADIUS.sm, alignItems: 'center' },
    btnText: { color: '#fff', fontWeight: '600' },
  });
