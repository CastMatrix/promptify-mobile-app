import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';

import { appConfig } from '../../core/config/appConfig';
import {
  getRemoteConfigValues,
  isVersionLower,
} from '../../core/firebase/remoteConfig';
import { AppText, Screen } from '../../design-system/components';
import { useTheme } from '../../design-system/themes/ThemeContext';
import { useAuthStore } from '../../features/auth/store/authStore';
import { AuthNavigator } from './AuthNavigator';
import { CoupleNavigator } from './CoupleNavigator';
import { linking } from './linking';

export function RootNavigator() {
  const status = useAuthStore(state => state.status);
  const theme = useTheme();
  const remote = getRemoteConfigValues();
  const base = theme.mode === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    dark: theme.mode === 'dark',
    colors: {
      ...base.colors,
      primary: theme.colors.accent,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.text,
      border: theme.colors.border,
      notification: theme.colors.error,
    },
  };

  if (remote.maintenanceMode) {
    return (
      <Screen scroll={false}>
        <AppText variant="headline">Maintenance</AppText>
        <AppText>Promptify is temporarily unavailable.</AppText>
      </Screen>
    );
  }

  if (
    remote.forceUpdate &&
    isVersionLower(appConfig.version, remote.minSupportedVersion)
  ) {
    return (
      <Screen scroll={false}>
        <AppText variant="headline">Update required</AppText>
        <AppText>Install the latest version of Promptify to continue.</AppText>
      </Screen>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme} linking={linking}>
      {status === 'authenticated' ? <CoupleNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
