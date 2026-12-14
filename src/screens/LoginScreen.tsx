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
import { loginUser, getAuthErrorMessage } from '../services/authService';
import { validateEmail, validatePassword } from '../utils/validation';
import { AuthStackParamList } from '../navigation/types';
import { useColors, Colors, FONT_SIZE, SPACING, RADIUS } from '../constants/theme';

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
    Keyboard.dismiss();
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
          <Text style={styles.eyebrow}>HARCAMAN SENİN KONTROLÜNDE</Text>
          <Text style={styles.title}>Bütçe Takip</Text>
          <Text style={styles.subtitle}>Finansal hedeflerine ulaşmak için giriş yap.</Text>

          <View style={styles.formCard}>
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
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            {!!authError && <Text style={styles.authError}>{authError}</Text>}

            <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
              {loading ? (
                <ActivityIndicator color={th.chipTextActive} />
              ) : (
                <Text style={styles.buttonText}>Giriş yap</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                Keyboard.dismiss();
                navigation.navigate('Register');
              }}>
              <Text style={styles.link}>Hesabın yok mu? <Text style={styles.linkStrong}>Kayıt ol</Text></Text>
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
    brandMark: { width: 66, height: 66, borderRadius: 24, backgroundColor: c.primarySoft, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm },
    brandSymbol: { color: c.primary, fontSize: 34, fontWeight: '800' },
    eyebrow: { fontSize: 10, letterSpacing: 1.4, fontWeight: '700', color: c.primary, textAlign: 'center' },
    title: { fontSize: 32, fontWeight: '800', color: c.text, textAlign: 'center' },
    subtitle: { fontSize: FONT_SIZE.body, color: c.sub, textAlign: 'center', marginBottom: SPACING.sm, lineHeight: 22 },
    formCard: { backgroundColor: c.card, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: SPACING.md, gap: SPACING.md },
    authError: { color: c.dangerText, backgroundColor: c.dangerBg, borderRadius: RADIUS.sm, padding: 10, fontSize: FONT_SIZE.small, textAlign: 'center' },
    button: { backgroundColor: c.primary, padding: 15, minHeight: 52, borderRadius: RADIUS.sm + 2, alignItems: 'center', justifyContent: 'center' },
    buttonText: { color: c.chipTextActive, fontWeight: '700', fontSize: FONT_SIZE.body },
    link: { color: c.sub, textAlign: 'center', fontSize: FONT_SIZE.small, paddingVertical: 3 },
    linkStrong: { color: c.primary, fontWeight: '700' },
  });
