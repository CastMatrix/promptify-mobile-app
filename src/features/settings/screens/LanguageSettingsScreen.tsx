import { useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { fetchCurrentUser, updateUserLocale } from '../../../core/api/usersApi';
import type { UserAccount } from '../../../core/api/apiTypes';
import {
  deviceLanguage,
  getExplicitLanguage,
  LANGUAGE_NATIVE_LABELS,
  setLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '../../../localization/i18n';
import {
  AppRadioGroup,
  Screen,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { QaBackdrop } from '../../couple/components/QaBackdrop';
import { SoftCard } from '../../couple/components/SoftCard';
import { ComposeHeader } from '../../couple/components/ComposeHeader';

export function LanguageSettingsScreen() {
  const ui = useTheme();
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const toast = useToast();
  const { home } = usePartnerHome();
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [languageChoice, setLanguageChoice] = useState<
    'system' | SupportedLanguage
  >(() => getExplicitLanguage() ?? 'system');

  useEffect(() => {
    let cancel = false;
    void fetchCurrentUser()
      .then(user => {
        if (!cancel) {
          setAccount(user);
        }
      })
      .catch(() => {
        if (!cancel) {
          setAccount(null);
        }
      });
    return () => {
      cancel = true;
    };
  }, []);

  const changeLanguage = (next: 'system' | SupportedLanguage) => {
    setLanguageChoice(next);
    setLanguage(next);
    const userId = account?.id ?? home.data?.youId;
    if (userId) {
      void updateUserLocale(
        userId,
        next === 'system' ? deviceLanguage() : next,
      ).catch(() => undefined);
    }
    setTimeout(() => {
      toast.show(i18n.t('settings.languageUpdated'));
    }, 60);
  };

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
        title={t('settings.language')}
        onBack={() => navigation.goBack()}
        showClose={false}
      />
      <SoftCard style={glassCardStyle}>
        <AppRadioGroup<'system' | SupportedLanguage>
          value={languageChoice}
          onChange={changeLanguage}
          options={[
            { label: t('settings.languageSystem'), value: 'system' },
            ...SUPPORTED_LANGUAGES.map(lng => ({
              label: LANGUAGE_NATIVE_LABELS[lng],
              value: lng as 'system' | SupportedLanguage,
            })),
          ]}
        />
      </SoftCard>
    </Screen>
  );
}
