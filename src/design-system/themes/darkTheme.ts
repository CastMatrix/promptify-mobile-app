import { BorderRadius } from '../tokens/borderRadius';
import { NeutralColors, StatusColors } from '../tokens/colors';
import { Shadows } from '../tokens/shadows';
import { Spacing } from '../tokens/spacing';
import { Typography } from '../tokens/typography';

import type { Theme } from './types';

export const darkTheme: Theme = {
  mode: 'dark',
  colors: {
    primary: NeutralColors.white,
    primaryPressed: NeutralColors.gray200,
    onPrimary: NeutralColors.gray950,
    secondary: NeutralColors.gray400,
    onSecondary: NeutralColors.gray950,
    accent: '#60A5FA',
    background: NeutralColors.gray950,
    surface: NeutralColors.gray900,
    surfaceElevated: '#27272A',
    text: NeutralColors.gray50,
    textSecondary: NeutralColors.gray400,
    textInverse: NeutralColors.gray950,
    border: '#3F3F46',
    success: '#4ADE80',
    warning: '#FBBF24',
    error: '#F87171',
    info: StatusColors.info,
    overlay: 'rgba(0, 0, 0, 0.65)',
    disabled: '#3F3F46',
    onDisabled: NeutralColors.gray500,
    inputBackground: NeutralColors.gray900,
    focus: '#60A5FA',
    danger: '#F87171',
    onDanger: NeutralColors.gray950,
  },
  spacing: Spacing,
  radius: BorderRadius,
  shadows: Shadows,
  typography: Typography,
};
