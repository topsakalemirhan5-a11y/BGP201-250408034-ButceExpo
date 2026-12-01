import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, TextInputProps, StyleSheet } from 'react-native';
import { useColors, Colors, FONT_SIZE, SPACING, RADIUS } from '../constants/theme';

interface FormFieldProps extends TextInputProps {
  error?: string | null;
}

export default function FormField({ error, style, ...inputProps }: FormFieldProps) {
  const th = useColors();
  const styles = useMemo(() => makeStyles(th), [th]);
  const [focused, setFocused] = useState(false);
  const { onFocus, onBlur } = inputProps;

  return (
    <View>
      <TextInput
        placeholderTextColor={th.muted}
        style={[styles.input, focused && styles.inputFocused, !!error && styles.inputError, style]}
        {...inputProps}
        onFocus={event => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={event => {
          setFocused(false);
          onBlur?.(event);
        }}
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
      borderRadius: RADIUS.sm + 2,
      paddingHorizontal: 15,
      paddingVertical: 13,
      minHeight: 50,
      fontSize: FONT_SIZE.body,
      color: c.text,
      backgroundColor: c.input,
    },
    inputFocused: { borderColor: c.primary, backgroundColor: c.card },
    inputError: { borderColor: c.danger },
    error: { color: c.danger, fontSize: FONT_SIZE.small, marginTop: SPACING.sm / 2 },
  });
