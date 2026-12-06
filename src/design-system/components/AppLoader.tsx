import { ActivityIndicator, View } from 'react-native';

import { useTheme } from '../themes/ThemeContext';
import { AppText } from './AppText';

export function AppLoader({ label = 'Loading' }: { label?: string }) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.spacing.md,
        backgroundColor: theme.colors.background,
      }}
    >
      <ActivityIndicator color={theme.colors.accent} size="large" />
      <AppText variant="body" color={theme.colors.textSecondary}>
        {label}
      </AppText>
    </View>
  );
}
