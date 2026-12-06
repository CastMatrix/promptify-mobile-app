import { useState } from 'react';

import { appConfig } from '../../../core/config/appConfig';
import { logAnalyticsEvent } from '../../../core/firebase/analytics';
import {
  AppButton,
  AppRadioGroup,
  AppText,
  Screen,
} from '../../../design-system/components';
import { useAuthStore } from '../../auth/store/authStore';
import {
  usePreferencesStore,
  type ThemePreference,
} from '../store/preferencesStore';

export function SettingsScreen() {
  const theme = usePreferencesStore(state => state.theme);
  const setTheme = usePreferencesStore(state => state.setTheme);
  const logout = useAuthStore(state => state.logout);
  const logoutEverywhere = useAuthStore(state => state.logoutEverywhere);
  const [busy, setBusy] = useState(false);

  return (
    <Screen>
      <AppText variant="headline">Settings</AppText>
      <AppRadioGroup<ThemePreference>
        label="Appearance"
        value={theme}
        onChange={setTheme}
        options={[
          { label: 'Use system setting', value: 'system' },
          { label: 'Light', value: 'light' },
          { label: 'Dark', value: 'dark' },
        ]}
      />
      <AppText variant="caption">{`${appConfig.name} ${appConfig.version}`}</AppText>
      <AppButton
        label="Sign out"
        variant="danger"
        loading={busy}
        onPress={() => {
          setBusy(true);
          void logAnalyticsEvent('logout')
            .then(() => logout())
            .finally(() => setBusy(false));
        }}
      />
      <AppButton
        label="Sign out everywhere"
        variant="ghost"
        disabled={busy}
        onPress={() => {
          setBusy(true);
          void logoutEverywhere().finally(() => setBusy(false));
        }}
      />
    </Screen>
  );
}
