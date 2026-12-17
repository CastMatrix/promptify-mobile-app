import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { AppRadioGroup, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { QaBackdrop } from '../../couple/components/QaBackdrop';
import { SoftCard } from '../../couple/components/SoftCard';
import { ComposeHeader } from '../../couple/components/ComposeHeader';
import {
  usePreferencesStore,
  type ThemePreference,
} from '../store/preferencesStore';

export function AppearanceSettingsScreen() {
  const ui = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation();
  const theme = usePreferencesStore(state => state.theme);
  const setTheme = usePreferencesStore(state => state.setTheme);

  const glassCardStyle = {
    backgroundColor:
      ui.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.55)',
    borderWidth: 1,
    borderColor:
      ui.mode === 'dark' ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)',
    shadowOpacity: 0,
    elevation: 0,
  };

  return (
    <Screen
      edges={['top', 'left', 'right']}
      backdrop={<QaBackdrop />}
      tabBarInset
    >
      <ComposeHeader
        title={t('settings.appearance')}
        onBack={() => navigation.goBack()}
        showClose={false}
      />
      <SoftCard style={glassCardStyle}>
        <AppRadioGroup<ThemePreference>
          value={theme}
          onChange={setTheme}
          options={[
            { label: t('settings.appearanceSystem'), value: 'system' },
            { label: t('settings.appearanceLight'), value: 'light' },
            { label: t('settings.appearanceDark'), value: 'dark' },
          ]}
        />
      </SoftCard>
    </Screen>
  );
}
