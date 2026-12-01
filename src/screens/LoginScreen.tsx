import React, { useMemo, useState } from 'react';
import { Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import FormField from '../components/FormField';
import { loginUser, getAuthErrorMessage } from '../services/authService';
import { validateEmail, validatePassword } from '../utils/validation';
import { AuthStackParamList } from '../navigation/types';
import { useColors, Colors, FONT_SIZE, SPACING } from '../constants/theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const emailError = submitted ? validateEmail(email) : null;
  const passwordError = submitted ? validatePassword(password) : null;

  const handleLogin = async () => {
    setSubmitted(true);
    setAuthError(null);
    if (validateEmail(email) || validatePassword(password)) {
      return;
    }
    setLoading(true);
    try {
      await loginUser(email, password);
    } catch (e) {
      setAuthError(getAuthErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Bütçe Takip</Text>
        <Text style={styles.subtitle}>Hesabına giriş yap</Text>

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
          placeholder="Şifre"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          error={passwordError}
        />

        {!!authError && <Text style={styles.authError}>{authError}</Text>}

        <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={th.chipTextActive} />
          ) : (
            <Text style={styles.buttonText}>Giriş yap</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={styles.link}>Hesabın yok mu? Kayıt ol</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    content: { flexGrow: 1, justifyContent: 'center', padding: SPACING.lg, gap: SPACING.md },
    title: { fontSize: 32, fontWeight: '700', color: c.text, textAlign: 'center' },
    subtitle: { fontSize: FONT_SIZE.body, color: c.sub, textAlign: 'center', marginBottom: SPACING.sm },
    authError: { color: c.danger, fontSize: FONT_SIZE.small, textAlign: 'center' },
    button: { backgroundColor: c.primary, padding: 14, borderRadius: 10, alignItems: 'center' },
    buttonText: { color: c.chipTextActive, fontWeight: '600', fontSize: FONT_SIZE.body },
    link: { color: c.primary, textAlign: 'center', fontSize: FONT_SIZE.body },
  });
