import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useBudget } from '../context/BudgetContext';
import TransactionForm from '../components/TransactionForm';
import { RootStackParamList } from '../navigation/types';
import { Transaction } from '../types';
import { useColors, Colors, FONT_SIZE, SPACING, RADIUS } from '../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'TransactionForm'>;

export default function TransactionFormScreen({ route, navigation }: Props) {
  const { transactionId } = route.params;
  const { transactions, categories, updateTransaction, restoreTransaction, removeTransaction } = useBudget();
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);

  const existing = transactions.find(t => t.id === transactionId);

  if (!existing) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.info}>İşlem bulunamadı.</Text>
      </View>
    );
  }

  const handleSubmit = (data: Omit<Transaction, 'id'>) => {
    updateTransaction(existing.id, data);
    navigation.goBack();
  };

  const confirmDelete = () => {
    Keyboard.dismiss();
    Alert.alert('Sil', 'Bu işlem silinsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          removeTransaction(existing.id);
          setTimeout(() => {
            Alert.alert(
              'İşlem silindi',
              'Bu işlemi geri almak ister misin?',
              [
                { text: 'Kapat', style: 'cancel' },
                { text: 'Geri al', onPress: () => restoreTransaction(existing) },
              ],
            );
          }, 250);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={{ padding: SPACING.md, paddingBottom: SPACING.xl }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        <TransactionForm
          categories={categories}
          initial={existing}
          submitLabel="Kaydet"
          onSubmit={handleSubmit}
        />
        <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete}>
          <Text style={styles.deleteText}>İşlemi sil</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    center: { alignItems: 'center', justifyContent: 'center' },
    info: { color: c.sub, fontSize: FONT_SIZE.body },
    deleteBtn: {
      marginTop: SPACING.md,
      padding: 15,
      minHeight: 52,
      borderRadius: RADIUS.sm + 2,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: c.dangerBg,
      backgroundColor: c.dangerBg,
      justifyContent: 'center',
    },
    deleteText: { color: c.dangerText, fontWeight: '700', fontSize: FONT_SIZE.body },
  });
