import { useColorScheme } from 'react-native';
import { useThemeMode } from '../context/ThemeContext';

export const light = {
  bg: '#f3f6fa',
  card: '#ffffff',
  surfaceAlt: '#f7f9fc',
  input: '#fbfcfe',
  text: '#18263d',
  sub: '#5f6f85',
  muted: '#8b9aaf',
  border: '#dce4ef',
  chip: '#e9eff6',
  chipActive: '#173f6b',
  chipText: '#4b5d73',
  chipTextActive: '#ffffff',
  primary: '#215a8e',
  primarySoft: '#e4eff8',
  danger: '#d44747',
  hero: '#102b46',
  income: '#0f766e',
  incomeSoft: '#ddf3f1',
  expense: '#d95656',
  expenseSoft: '#fff0ed',
  heroText: '#f7faff',
  heroSub: '#b7c7da',
  shadow: '#18304a',
  overlay: 'rgba(0,0,0,0.4)',
  dangerBg: '#fdebea',
  dangerText: '#b72f37',
};

export const dark: typeof light = {
  bg: '#0b1220',
  card: '#121c2d',
  surfaceAlt: '#0e1928',
  input: '#101a2a',
  text: '#e8eef7',
  sub: '#a4b2c5',
  muted: '#7889a0',
  border: '#27364b',
  chip: '#1c2a3e',
  chipActive: '#3172a8',
  chipText: '#c1ccda',
  chipTextActive: '#ffffff',
  primary: '#6eb6e8',
  primarySoft: '#172e46',
  danger: '#ff8585',
  hero: '#0e2742',
  income: '#5dd4c4',
  incomeSoft: '#123a38',
  expense: '#ff8983',
  expenseSoft: '#3b2421',
  heroText: '#ffffff',
  heroSub: '#b3c5da',
  shadow: '#000000',
  overlay: 'rgba(0,0,0,0.6)',
  dangerBg: '#3b2421',
  dangerText: '#ffaaa3',
};

export type Colors = typeof light;

export function useIsDark() {
  const scheme = useColorScheme();
  const { mode } = useThemeMode();
  return mode === 'system' ? scheme === 'dark' : mode === 'dark';
}

export function useColors(): Colors {
  return useIsDark() ? dark : light;
}

export const FONT_SIZE = {
  small: 12,
  body: 15,
  subtitle: 18,
  title: 22,
  display: 32,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const RADIUS = {
  sm: 10,
  md: 16,
  lg: 22,
  pill: 999,
};
