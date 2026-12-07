import { BorderRadius } from '../tokens/borderRadius';
import { BrandColors, NeutralColors, StatusColors } from '../tokens/colors';
import { Shadows } from '../tokens/shadows';
import { Spacing } from '../tokens/spacing';
import { Typography } from '../tokens/typography';

import type { Theme } from './types';

export const darkTheme: Theme = {
  mode: 'dark',
  colors: {
    primary: BrandColors.primary,
    primaryPressed: '#FF8787',
    onPrimary: NeutralColors.white,
    secondary: BrandColors.secondary,
    onSecondary: '#2C2420',
    accent: '#FF8A8A',
    lavender: '#C4B5FD',
    background: '#121216',
    surface: '#1E1E24',
    surfaceElevated: '#2A2A32',
    text: '#F7F1EA',
    textSecondary: '#C4B6AA',
    textInverse: '#121216',
    border: '#34323A',
    success: '#4ADE80',
    warning: '#FBBF24',
    error: '#F87171',
    info: StatusColors.info,
    overlay: 'rgba(0, 0, 0, 0.65)',
    disabled: '#3F3F46',
    onDisabled: NeutralColors.gray500,
    inputBackground: '#1E1E24',
    focus: '#FF8A8A',
    danger: '#F87171',
    onDanger: NeutralColors.gray950,
  },
  spacing: Spacing,
  radius: BorderRadius,
  shadows: Shadows,
  typography: Typography,
};
