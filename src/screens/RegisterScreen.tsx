import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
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
import { useColors, Colors, FONT_SIZE, SPACING, RADIUS } from '../constants/theme';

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
    Keyboard.dismiss();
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
      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag">
          <View style={styles.brandMark}>
            <Text style={styles.brandSymbol}>₺</Text>
          </View>
          <Text style={styles.eyebrow}>YENİ BİR BAŞLANGIÇ</Text>
          <Text style={styles.title}>Hesap oluştur</Text>
          <Text style={styles.subtitle}>Bütçeni takip etmeye birkaç adımda başla.</Text>

          <View style={styles.formCard}>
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
              returnKeyType="done"
              onSubmitEditing={handleRegister}
            />

            {!!authError && <Text style={styles.authError}>{authError}</Text>}

            <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
              {loading ? (
                <ActivityIndicator color={th.chipTextActive} />
              ) : (
                <Text style={styles.buttonText}>Hesap oluştur</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                Keyboard.dismiss();
                navigation.goBack();
              }}>
              <Text style={styles.link}>Zaten hesabın var mı? <Text style={styles.linkStrong}>Giriş yap</Text></Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg },
    keyboardAvoiding: { flex: 1 },
    content: { flexGrow: 1, justifyContent: 'center', padding: SPACING.lg, gap: SPACING.sm },
    brandMark: { width: 58, height: 58, borderRadius: 21, backgroundColor: c.primarySoft, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
    brandSymbol: { color: c.primary, fontSize: 30, fontWeight: '800' },
    eyebrow: { fontSize: 10, letterSpacing: 1.4, fontWeight: '700', color: c.primary, textAlign: 'center' },
    title: { fontSize: 30, fontWeight: '800', color: c.text, textAlign: 'center' },
    subtitle: { fontSize: FONT_SIZE.body, color: c.sub, textAlign: 'center', marginBottom: SPACING.sm, lineHeight: 22 },
    formCard: { backgroundColor: c.card, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: SPACING.md, gap: SPACING.md },
    authError: { color: c.dangerText, backgroundColor: c.dangerBg, borderRadius: RADIUS.sm, padding: 10, fontSize: FONT_SIZE.small, textAlign: 'center' },
    button: { backgroundColor: c.primary, padding: 15, minHeight: 52, borderRadius: RADIUS.sm + 2, alignItems: 'center', justifyContent: 'center' },
    buttonText: { color: c.chipTextActive, fontWeight: '700', fontSize: FONT_SIZE.body },
    link: { color: c.sub, textAlign: 'center', fontSize: FONT_SIZE.small, paddingVertical: 3 },
    linkStrong: { color: c.primary, fontWeight: '700' },
  });
