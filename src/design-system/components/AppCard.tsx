import { View, type ViewProps } from 'react-native';

import { useTheme } from '../themes/ThemeContext';

export function AppCard({ style, ...props }: ViewProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
          borderWidth: 1,
          borderColor: theme.colors.border,
        },
        theme.shadows.sm,
        style,
      ]}
      {...props}
    />
  );
}
