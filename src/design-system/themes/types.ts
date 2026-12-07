import type { TextStyle } from 'react-native';

import type { BorderRadius } from '../tokens/borderRadius';
import type { Elevation } from '../tokens/shadows';
import type { Spacing } from '../tokens/spacing';
import type { TextVariant } from '../tokens/typography';

export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  secondary: string;
  onSecondary: string;
  accent: string;
  lavender: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  text: string;
  textSecondary: string;
  textInverse: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  overlay: string;
  disabled: string;
  onDisabled: string;
  inputBackground: string;
  focus: string;
  danger: string;
  onDanger: string;
}

export interface Theme {
  mode: ThemeMode;
  colors: ThemeColors;
  spacing: typeof Spacing;
  radius: typeof BorderRadius;
  shadows: Record<'none' | 'sm' | 'md' | 'lg', Elevation>;
  typography: Record<TextVariant, TextStyle>;
}
