import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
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
import { fetchCurrentUser } from '../../core/api/usersApi';
import { setNotificationOpenHandler } from '../../core/firebase/messaging';
import { applyServerLocale } from '../../localization/i18n';
import { linking } from './linking';
import { deepestRouteName, setCurrentRouteName } from './currentRoute';
import { navigationRef } from './navigationRef';

export function RootNavigator() {
  const status = useAuthStore(state => state.status);
  const theme = useTheme();
  const { t } = useTranslation();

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
        navigate('MainTabs', { screen: 'Chat' });
      } else if (route === 'Questions') {
        navigate('Questions');
      } else if (route === 'Mixtape') {
        navigate('Mixtape');
      } else if (
        route === 'Today' ||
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

  // Follow the account's language preference across devices, unless
  // this device has an explicit in-app choice.
  useEffect(() => {
    if (status !== 'authenticated') {
      return;
    }
    let cancelled = false;
    fetchCurrentUser()
      .then(user => {
        if (!cancelled) {
          applyServerLocale(user.locale);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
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
        <AppText variant="headline">{t('errors.maintenanceTitle')}</AppText>
        <AppText>{t('errors.maintenanceBody')}</AppText>
      </Screen>
    );
  }

  if (
    remote.forceUpdate &&
    isVersionLower(appConfig.version, remote.minSupportedVersion)
  ) {
    return (
      <Screen scroll={false}>
        <AppText variant="headline">{t('errors.updateRequiredTitle')}</AppText>
        <AppText>{t('errors.updateRequiredBody')}</AppText>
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
