import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { fetchCurrentUser } from '../../../core/api/usersApi';
import type { UserAccount } from '../../../core/api/apiTypes';
import { appConfig } from '../../../core/config/appConfig';
import { logAnalyticsEvent } from '../../../core/firebase/analytics';
import {
  AppButton,
  AppRadioGroup,
  AppText,
  Screen,
  useToast,
} from '../../../design-system/components';
import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useAuthStore } from '../../auth/store/authStore';
import {
  CouplePortrait,
  PORTRAIT_LOOKS,
} from '../../couple/components/CouplePortrait';
import { QaBackdrop } from '../../couple/components/QaBackdrop';
import { SoftCard } from '../../couple/components/SoftCard';
import { coupleName } from '../../couple/model/googleWeather';
import { useCoupleStore } from '../../couple/store/useCoupleStore';
import {
  usePreferencesStore,
  type ThemePreference,
} from '../store/preferencesStore';

export function SettingsScreen() {
  const ui = useTheme();
  const theme = usePreferencesStore(state => state.theme);
  const setTheme = usePreferencesStore(state => state.setTheme);
  const you = useCoupleStore(state => state.you);
  const partner = useCoupleStore(state => state.partner);
  const portraits = useCoupleStore(state => state.portraits);
  const setOwnPortrait = useCoupleStore(state => state.setOwnPortrait);
  const unlink = useCoupleStore(state => state.unlink);
  const toast = useToast();
  const logout = useAuthStore(state => state.logout);
  const logoutEverywhere = useAuthStore(state => state.logoutEverywhere);
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const [busy, setBusy] = useState(false);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [choosing, setChoosing] = useState(false);
  const yourPortrait = portraits[coupleName(you)];
  const partnerPortrait = portraits[coupleName(partner)];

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

  const open = (screen: 'ThemeStudio' | 'WidgetStack') => {
    const parent =
      navigation.getParent<NativeStackNavigationProp<CoupleStackParamList>>();
    (parent ?? navigation).navigate(screen);
  };

  const signOut = (everywhere: boolean) => {
    setBusy(true);
    const finish = everywhere ? logoutEverywhere : logout;
    void logAnalyticsEvent('logout')
      .then(() => {
        unlink();
        return finish();
      })
      .finally(() => setBusy(false));
  };

  const profileWash = ui.mode === 'dark' ? '#2A2440' : '#F6F1FF';

  return (
    <Screen edges={['top', 'left', 'right']} backdrop={<QaBackdrop />}>
      <View style={{ gap: ui.spacing.xs }}>
        <AppText variant="caption" color={ui.colors.textSecondary}>
          This phone
        </AppText>
        <AppText variant="headline">Settings</AppText>
      </View>
      <SoftCard style={{ backgroundColor: profileWash }}>
        <CouplePortrait
          you={you}
          partner={partner}
          yourPortrait={yourPortrait}
          partnerPortrait={partnerPortrait}
          ringColor={profileWash}
          onEditOwn={() => setChoosing(current => !current)}
          onPartnerPress={() =>
            toast.show(`Only ${partner} can change that photo.`)
          }
        />
        <AppText variant="caption" color={ui.colors.textSecondary}>
          {`Tap the pencil to change yours. ${partner}'s photo stays theirs.`}
        </AppText>
        {choosing ? (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: ui.spacing.sm,
            }}
          >
            {PORTRAIT_LOOKS.map(look => {
              const selected = look.id === yourPortrait;
              return (
                <Pressable
                  key={look.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${look.id} portrait`}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setOwnPortrait(look.id);
                    setChoosing(false);
                    toast.show('Updated your photo.');
                  }}
                  style={{
                    width: Dimensions.touchTarget,
                    height: Dimensions.touchTarget,
                    borderRadius: Dimensions.touchTarget / 2,
                    backgroundColor: look.color,
                    borderWidth: selected ? 3 : 2,
                    borderColor: selected ? ui.colors.text : profileWash,
                  }}
                />
              );
            })}
          </View>
        ) : null}
        <AppText variant="caption" color={ui.colors.lavender}>
          Signed in as
        </AppText>
        <AppText variant="title">{account?.name ?? you}</AppText>
        <AppText variant="caption" color={ui.colors.textSecondary}>
          {account
            ? `${account.email} · ${account.roles.join(', ') || 'No role'}`
            : 'Account details are not loaded from the server yet.'}
        </AppText>
      </SoftCard>
      <SoftCard>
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
      </SoftCard>
      <SoftCard>
        <AppText variant="title">Widget</AppText>
        <AppButton
          label="Widget themes"
          variant="secondary"
          onPress={() => open('ThemeStudio')}
        />
        <AppButton
          label="Widget stack"
          variant="outline"
          onPress={() => open('WidgetStack')}
        />
      </SoftCard>
      <SoftCard>
        <AppText variant="title">Account</AppText>
        <AppButton
          label="Sign out"
          variant="danger"
          loading={busy}
          onPress={() => signOut(false)}
        />
        <AppButton
          label="Sign out everywhere"
          variant="ghost"
          disabled={busy}
          onPress={() => signOut(true)}
        />
      </SoftCard>
      <AppText variant="caption" align="center" color={ui.colors.textSecondary}>
        {`${appConfig.name} ${appConfig.version}`}
      </AppText>
    </Screen>
  );
}
