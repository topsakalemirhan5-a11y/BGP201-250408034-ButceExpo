import { useColorScheme } from 'react-native';
import { useThemeMode } from '../context/ThemeContext';

export const light = {
  bg: '#f4f7f5',
  card: '#ffffff',
  surfaceAlt: '#f8fbf9',
  input: '#fbfdfc',
  text: '#17251e',
  sub: '#63736b',
  muted: '#91a098',
  border: '#e3ebe6',
  chip: '#edf3ef',
  chipActive: '#176b4d',
  chipText: '#53645b',
  chipTextActive: '#ffffff',
  primary: '#187653',
  primarySoft: '#e5f3eb',
  danger: '#d44747',
  hero: '#164b39',
  income: '#16845a',
  incomeSoft: '#e4f4eb',
  expense: '#d95656',
  expenseSoft: '#fff0ed',
  heroText: '#f7fff9',
  heroSub: '#b7d5c7',
  shadow: '#183a2c',
  overlay: 'rgba(0,0,0,0.4)',
  dangerBg: '#fdebea',
  dangerText: '#b72f37',
};

export const dark: typeof light = {
  bg: '#0d1712',
  card: '#16231c',
  surfaceAlt: '#111e17',
  input: '#101b15',
  text: '#edf5ef',
  sub: '#a5b5aa',
  muted: '#7d8f83',
  border: '#293a30',
  chip: '#203128',
  chipActive: '#2d8a65',
  chipText: '#c5d1c9',
  chipTextActive: '#ffffff',
  primary: '#54c895',
  primarySoft: '#19392b',
  danger: '#ff8585',
  hero: '#123d2d',
  income: '#5bd7a0',
  incomeSoft: '#18382a',
  expense: '#ff8983',
  expenseSoft: '#3b2421',
  heroText: '#ffffff',
  heroSub: '#b7d5c7',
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
