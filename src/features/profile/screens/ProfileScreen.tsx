import { AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';

export function ProfileScreen() {
  const theme = useTheme();

  return (
    <Screen>
      <AppText variant="headline">Profile</AppText>
      <AppText color={theme.colors.textSecondary}>
        Account details are not loaded from the server yet.
      </AppText>
    </Screen>
  );
}
