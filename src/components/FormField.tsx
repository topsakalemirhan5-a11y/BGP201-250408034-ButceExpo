import React, { useMemo } from 'react';
import { View, Text, TextInput, TextInputProps, StyleSheet } from 'react-native';
import { useColors, Colors, FONT_SIZE, SPACING } from '../constants/theme';

interface FormFieldProps extends TextInputProps {
  error?: string | null;
}

export default function FormField({ error, style, ...inputProps }: FormFieldProps) {
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);

  return (
    <View>
      <TextInput
        placeholderTextColor={th.muted}
        style={[styles.input, !!error && styles.inputError, style]}
        {...inputProps}
      />
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const makeStyles = (c: Colors) =>
  StyleSheet.create({
    input: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 10,
      padding: 12,
      fontSize: FONT_SIZE.body,
      color: c.text,
    },
    inputError: { borderColor: c.danger },
    error: { color: c.danger, fontSize: FONT_SIZE.small, marginTop: SPACING.sm / 2 },
  });
