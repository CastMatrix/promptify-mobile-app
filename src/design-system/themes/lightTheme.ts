import { BorderRadius } from '../tokens/borderRadius';
import { BrandColors, NeutralColors, StatusColors } from '../tokens/colors';
import { Shadows } from '../tokens/shadows';
import { Spacing } from '../tokens/spacing';
import { Typography } from '../tokens/typography';

import type { Theme } from './types';

export const lightTheme: Theme = {
  mode: 'light',
  colors: {
    primary: BrandColors.primary,
    primaryPressed: BrandColors.primaryPressed,
    onPrimary: BrandColors.onPrimary,
    secondary: BrandColors.secondary,
    onSecondary: BrandColors.onSecondary,
    accent: BrandColors.accent,
    lavender: BrandColors.lavender,
    background: '#DBC1F8',
    surface: NeutralColors.white,
    surfaceElevated: NeutralColors.white,
    text: '#2C2420',
    textSecondary: '#8A7568',
    textInverse: NeutralColors.white,
    border: '#E7DCD2',
    success: StatusColors.success,
    warning: StatusColors.warning,
    error: StatusColors.error,
    info: StatusColors.info,
    overlay: 'rgba(0, 0, 0, 0.45)',
    disabled: NeutralColors.gray200,
    onDisabled: NeutralColors.gray500,
    inputBackground: NeutralColors.white,
    focus: BrandColors.accent,
    danger: StatusColors.error,
    onDanger: NeutralColors.white,
  },
  spacing: Spacing,
  radius: BorderRadius,
  shadows: Shadows,
  typography: Typography,
};
