import { useEffect } from 'react';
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
import { setNotificationOpenHandler } from '../../core/firebase/messaging';
import { linking } from './linking';
import { deepestRouteName, setCurrentRouteName } from './currentRoute';
import { navigationRef } from './navigationRef';

export function RootNavigator() {
  const status = useAuthStore(state => state.status);
  const theme = useTheme();

  // Push taps land here: chat messages open Chat, content pushes open
  // their tab. Registered once signed in; cleared on sign-out.
  useEffect(() => {
    setNotificationOpenHandler(route => {
      if (status !== 'authenticated' || !navigationRef.isReady()) {
        return;
      }
      // The container is typed by the root auth/main stacks; push
      // destinations live in the couple stack beneath them.
      const navigate = (name: string, params?: object) => {
        (navigationRef.navigate as (n: string, p?: object) => void)(
          name,
          params,
        );
      };
      if (route === 'Chat') {
        navigate('Chat');
      } else if (route === 'Questions') {
        navigate('Questions');
      } else if (
        route === 'Today' ||
        route === 'Mixtape' ||
        route === 'Vault' ||
        route === 'Play' ||
        route === 'Settings'
      ) {
        navigate('MainTabs', { screen: route });
      } else {
        navigate('MainTabs', { screen: 'Today' });
      }
    });
    return () => {
      setNotificationOpenHandler(() => undefined);
    };
  }, [status]);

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
    <NavigationContainer
      ref={navigationRef}
      theme={navigationTheme}
      linking={linking}
      onStateChange={state => setCurrentRouteName(deepestRouteName(state))}
      onReady={() =>
        setCurrentRouteName(navigationRef.getCurrentRoute()?.name ?? null)
      }
    >
      {status === 'authenticated' ? <CoupleNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
