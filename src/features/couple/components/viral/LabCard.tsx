import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';

export function LabCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const theme = useTheme();

  return (
    <View
      style={{
        gap: theme.spacing.md,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        ...theme.shadows.sm,
      }}
    >
      <AppText variant="title">{title}</AppText>
      {children}
    </View>
  );
}
