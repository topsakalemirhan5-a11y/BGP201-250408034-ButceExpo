import React, { useMemo, useState } from 'react';
import { Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import FormField from '../components/FormField';
import { registerUser, getAuthErrorMessage } from '../services/authService';
import {
  validateName,
  validateEmail,
  validatePassword,
  validatePasswordConfirm,
} from '../utils/validation';
import { AuthStackParamList } from '../navigation/types';
import { useColors, Colors, FONT_SIZE, SPACING } from '../constants/theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export default function RegisterScreen({ navigation }: Props) {
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const nameError = submitted ? validateName(name) : null;
  const emailError = submitted ? validateEmail(email) : null;
  const passwordError = submitted ? validatePassword(password) : null;
  const confirmError = submitted ? validatePasswordConfirm(password, confirm) : null;

  const handleRegister = async () => {
    setSubmitted(true);
    setAuthError(null);
    if (
      validateName(name) ||
      validateEmail(email) ||
      validatePassword(password) ||
      validatePasswordConfirm(password, confirm)
    ) {
      return;
    }
    setLoading(true);
    try {
      await registerUser(name, email, password);
    } catch (e) {
      setAuthError(getAuthErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Kayıt ol</Text>

        <FormField placeholder="Ad Soyad" value={name} onChangeText={setName} error={nameError} />
        <FormField
          placeholder="E-posta"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          error={emailError}
        />
        <FormField
          placeholder="Şifre (en az 6 karakter)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          error={passwordError}
        />
        <FormField
          placeholder="Şifre tekrar"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
          autoCapitalize="none"
          error={confirmError}
        />

        {!!authError && <Text style={styles.authError}>{authError}</Text>}

        <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={th.chipTextActive} />
          ) : (
            <Text style={styles.buttonText}>Hesap oluştur</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.link}>Zaten hesabın var mı? Giriş yap</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    content: { flexGrow: 1, justifyContent: 'center', padding: SPACING.lg, gap: SPACING.md },
    title: { fontSize: FONT_SIZE.title, fontWeight: '700', color: c.text, textAlign: 'center' },
    authError: { color: c.danger, fontSize: FONT_SIZE.small, textAlign: 'center' },
    button: { backgroundColor: c.primary, padding: 14, borderRadius: 10, alignItems: 'center' },
    buttonText: { color: c.chipTextActive, fontWeight: '600', fontSize: FONT_SIZE.body },
    link: { color: c.primary, textAlign: 'center', fontSize: FONT_SIZE.body },
  });
