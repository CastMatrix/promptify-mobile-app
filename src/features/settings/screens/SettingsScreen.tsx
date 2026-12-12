import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import {
  fetchCurrentUser,
  updateUserAvatar,
  updateUserLocale,
} from '../../../core/api/usersApi';
import {
  deviceLanguage,
  getExplicitLanguage,
  setLanguage,
  type SupportedLanguage,
} from '../../../localization/i18n';
import {
  formatDistanceKm as formatKm,
  formatRelativeTime,
} from '../../../localization/formatting';
import type { UserAccount } from '../../../core/api/apiTypes';
import { appConfig } from '../../../core/config/appConfig';
import { logAnalyticsEvent } from '../../../core/firebase/analytics';
import {
  AppButton,
  AppRadioGroup,
  AppSwitch,
  AppText,
  Screen,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import { useFeature } from '../../../core/features/featureFlags';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useAuthStore } from '../../auth/store/authStore';
import { CouplePortrait } from '../../couple/components/CouplePortrait';
import { unlinkPartnerHome, uploadMedia } from '../../vinyl/api/vinylApi';
import { usePartnerHome, vinylKeys } from '../../vinyl/hooks/useVinylRecords';
import { pickPhoto } from '../../vinyl/media/pickPhoto';
import {
  isLocationAvailable,
  requestLocationPermission,
  sendStopSharing,
  useDistanceView,
} from '../../location/hooks/useLocationSharing';
import { isStaleLocation } from '../../location/model/geo';
import { useLocationSharingStore } from '../../location/store/locationStore';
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
  const { t, i18n } = useTranslation();
  const theme = usePreferencesStore(state => state.theme);
  const setTheme = usePreferencesStore(state => state.setTheme);
  const you = useCoupleStore(state => state.you);
  const partner = useCoupleStore(state => state.partner);
  const portraits = useCoupleStore(state => state.portraits);
  const unlink = useCoupleStore(state => state.unlink);
  const toast = useToast();
  const { confirm } = useConfirm();
  const logout = useAuthStore(state => state.logout);
  const logoutEverywhere = useAuthStore(state => state.logoutEverywhere);
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const [busy, setBusy] = useState(false);
  const [unlinkBusy, setUnlinkBusy] = useState(false);
  const [languageChoice, setLanguageChoice] = useState<
    'system' | SupportedLanguage
  >(() => getExplicitLanguage() ?? 'system');
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const yourPortrait = portraits[coupleName(you)];
  const partnerPortrait = portraits[coupleName(partner)];
  const queryClient = useQueryClient();
  const { home } = usePartnerHome();
  // Real account names and photos come from the backend home; signed-in
  // account and demo names remain fallbacks while it loads.
  const displayYou = home.data?.youName ?? account?.name ?? you;
  const displayPartner = home.data?.partnerName ?? partner;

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

  const open = (screen: 'ThemeStudio' | 'WidgetStack') => {
    const parent =
      navigation.getParent<NativeStackNavigationProp<CoupleStackParamList>>();
    (parent ?? navigation).navigate(screen);
  };

  const confirmUnlink = async () => {
    const agreed = await confirm({
      title: t('settings.unlinkTitle', { partner: displayPartner }),
      message: t('settings.unlinkMessage'),
      confirmLabel: t('settings.unlinkAction'),
      destructive: true,
    });
    if (!agreed) {
      return;
    }
    setUnlinkBusy(true);
    try {
      await unlinkPartnerHome();
      await queryClient.invalidateQueries({ queryKey: vinylKeys.home });
      toast.show(t('settings.unlinkedToast'));
    } catch (error) {
      toast.show(
        error instanceof AppError
          ? toUserMessage(error)
          : t('settings.unlinkFailed'),
      );
    } finally {
      setUnlinkBusy(false);
    }
  };

  const signOut = (everywhere: boolean) => {
    void (async () => {
      const agreed = await confirm({
        title: everywhere
          ? t('settings.signOutEverywhereTitle')
          : t('settings.signOutTitle'),
        message: everywhere
          ? t('settings.signOutEverywhereMessage')
          : t('settings.signOutMessage'),
        confirmLabel: t('settings.signOut'),
        destructive: true,
      });
      if (!agreed) {
        return;
      }
      setBusy(true);
      const finish = everywhere ? logoutEverywhere : logout;
      try {
        await logAnalyticsEvent('logout');
        unlink();
        await finish();
      } finally {
        setBusy(false);
      }
    })();
  };

  const changeOwnPhoto = async () => {
    const userId = home.data?.youId ?? account?.id;
    if (photoBusy) {
      return;
    }
    if (!userId) {
      toast.show(t('settings.photoStillLoading'));
      return;
    }
    setPhotoBusy(true);
    try {
      const picked = await pickPhoto();
      if (!picked) {
        return;
      }
      const key = await uploadMedia({
        purpose: 'avatar-photo',
        fileUri: picked.uri,
        contentType: picked.contentType,
      });
      await updateUserAvatar(userId, key);
      await queryClient.invalidateQueries({ queryKey: vinylKeys.home });
      toast.show(t('settings.photoUpdated'));
    } catch (error) {
      toast.show(
        error instanceof AppError
          ? toUserMessage(error)
          : t('settings.photoUpdateFailed'),
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const removeOwnPhoto = async () => {
    const userId = home.data?.youId ?? account?.id;
    if (photoBusy || !userId) {
      return;
    }
    setPhotoBusy(true);
    try {
      await updateUserAvatar(userId, null);
      await queryClient.invalidateQueries({ queryKey: vinylKeys.home });
      toast.show(t('settings.photoRemoved'));
    } catch (error) {
      toast.show(
        error instanceof AppError
          ? toUserMessage(error)
          : t('settings.photoRemoveFailed'),
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const locationEnabled = useFeature('locationSharing');
  const sharingEnabled = useLocationSharingStore(state => state.sharingEnabled);
  const setSharingEnabled = useLocationSharingStore(
    state => state.setSharingEnabled,
  );
  const permissionAsked = useLocationSharingStore(
    state => state.permissionAsked,
  );
  const permissionGranted = useLocationSharingStore(
    state => state.permissionGranted,
  );
  const setPermissionAsked = useLocationSharingStore(
    state => state.setPermissionAsked,
  );
  const setPermissionGranted = useLocationSharingStore(
    state => state.setPermissionGranted,
  );
  const { data: distanceView } = useDistanceView();
  const [locationBusy, setLocationBusy] = useState(false);

  const toggleSharing = async (next: boolean) => {
    if (locationBusy) {
      return;
    }
    if (!next) {
      // Stop on the server first-class: the stored fix is deleted straight
      // away, so the partner stops seeing a distance immediately.
      setSharingEnabled(false);
      setLocationBusy(true);
      try {
        await sendStopSharing();
        toast.show(t('settings.locationOff'));
      } catch {
        toast.show(t('settings.locationOffLocal'));
      } finally {
        setLocationBusy(false);
      }
      return;
    }
    if (!isLocationAvailable()) {
      toast.show(t('settings.locationBuildUpdate'));
      return;
    }
    setLocationBusy(true);
    try {
      const granted = permissionGranted || (await requestLocationPermission());
      setPermissionAsked(true);
      setPermissionGranted(granted);
      if (!granted) {
        toast.show(
          permissionAsked
            ? t('settings.locationPermissionOffSettings')
            : t('settings.locationPermissionAsk'),
        );
        return;
      }
      setSharingEnabled(true);
      toast.show(t('settings.locationOn'));
    } finally {
      setLocationBusy(false);
    }
  };

  const updatedAgo = distanceView?.lastUpdatedAt
    ? formatRelativeTime(distanceView.lastUpdatedAt)
    : '';
  const sharingStatus =
    distanceView?.sharing &&
    distanceView.partnerSharing &&
    distanceView.distanceKm != null
      ? `${
          isStaleLocation(distanceView.lastUpdatedAt, Date.now())
            ? `${t('settings.locationLastKnown')} · `
            : ''
        }${formatKm(distanceView.distanceKm)} ${t('settings.distanceUnit')}${
          distanceView.partnerCity
            ? ` · ${t('settings.locationPartnerIn', {
                partner: displayPartner,
                city: distanceView.partnerCity,
              })}`
            : ''
        }${
          updatedAgo
            ? ` · ${t('settings.locationUpdated', { time: updatedAgo })}`
            : ''
        }`
      : distanceView?.sharing
      ? t('settings.locationWaitingForPartner', { partner: displayPartner })
      : distanceView?.partnerSharing
      ? t('settings.locationPartnerSharing', { partner: displayPartner })
      : permissionAsked && !permissionGranted
      ? t('settings.locationAccessOff')
      : t('settings.locationIdle');

  const profileWash = ui.mode === 'dark' ? '#2A2440' : '#F6F1FF';
  // Frosted-glass cards like Today's glass surfaces: translucent fill, soft
  // border, no shadow.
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
      <View style={{ gap: ui.spacing.xs }}>
        <AppText variant="caption" color={ui.colors.textSecondary}>
          {t('settings.thisPhone')}
        </AppText>
        <AppText variant="headline">{t('settings.title')}</AppText>
      </View>
      <SoftCard style={glassCardStyle}>
        <CouplePortrait
          you={displayYou}
          partner={displayPartner}
          yourPortrait={yourPortrait}
          partnerPortrait={partnerPortrait}
          yourImageUrl={home.data?.youAvatarUrl}
          partnerImageUrl={home.data?.partnerAvatarUrl}
          ringColor={profileWash}
          onEditOwn={changeOwnPhoto}
          onPartnerPress={() =>
            toast.show(
              t('settings.onlyPartnerPhoto', { partner: displayPartner }),
            )
          }
        />
        <AppText variant="caption" color={ui.colors.textSecondary}>
          {t('settings.tapPhotoCaption', { partner: displayPartner })}
        </AppText>
        {home.data?.youAvatarUrl ? (
          <AppButton
            label={t('settings.removePhoto')}
            variant="ghost"
            loading={photoBusy}
            onPress={removeOwnPhoto}
          />
        ) : null}
        <AppText variant="caption" color={ui.colors.primary}>
          {t('settings.signedInAs')}
        </AppText>
        <AppText variant="title">{account?.name ?? you}</AppText>
        <AppText variant="caption" color={ui.colors.textSecondary}>
          {account
            ? `${account.email} · ${
                account.roles.join(', ') || t('settings.noRole')
              }`
            : t('settings.accountNotLoaded')}
        </AppText>
      </SoftCard>
      {locationEnabled ? (
        <SoftCard style={glassCardStyle}>
          <AppText variant="title">{t('settings.locationTitle')}</AppText>
          <AppSwitch
            label={t('settings.shareMyLocation')}
            value={sharingEnabled}
            disabled={locationBusy}
            onValueChange={next => {
              void toggleSharing(next);
            }}
          />
          <AppText variant="caption" color={ui.colors.textSecondary}>
            {sharingStatus}
          </AppText>
        </SoftCard>
      ) : null}
      <SoftCard style={glassCardStyle}>
        <AppRadioGroup<'system' | SupportedLanguage>
          label={t('settings.language')}
          value={languageChoice}
          onChange={changeLanguage}
          options={[
            { label: t('settings.languageSystem'), value: 'system' },
            { label: 'English', value: 'en' },
            { label: 'தமிழ்', value: 'ta' },
            { label: 'हिन्दी', value: 'hi' },
            { label: 'Español', value: 'es' },
            { label: 'മലയാളം', value: 'ml' },
            { label: 'తెలుగు', value: 'te' },
            { label: 'ಕನ್ನಡ', value: 'kn' },
            { label: '中文', value: 'zh' },
            { label: '日本語', value: 'ja' },
          ]}
        />
      </SoftCard>
      <SoftCard style={glassCardStyle}>
        <AppRadioGroup<ThemePreference>
          label={t('settings.appearance')}
          value={theme}
          onChange={setTheme}
          options={[
            { label: t('settings.appearanceSystem'), value: 'system' },
            { label: t('settings.appearanceLight'), value: 'light' },
            { label: t('settings.appearanceDark'), value: 'dark' },
          ]}
        />
      </SoftCard>
      <SoftCard style={glassCardStyle}>
        <AppText variant="title">{t('settings.widgetTitle')}</AppText>
        <AppButton
          label={t('settings.widgetThemes')}
          variant="secondary"
          onPress={() => open('ThemeStudio')}
        />
        <AppButton
          label={t('settings.widgetStack')}
          variant="outline"
          onPress={() => open('WidgetStack')}
        />
      </SoftCard>
      <SoftCard style={glassCardStyle}>
        <AppText variant="title">{t('settings.accountTitle')}</AppText>
        {home.data?.status === 'linked' ? (
          <AppButton
            label={t('settings.unlinkFrom', { partner: displayPartner })}
            variant="danger"
            loading={unlinkBusy}
            disabled={busy}
            onPress={() => {
              void confirmUnlink();
            }}
          />
        ) : null}
        <AppButton
          label={t('settings.signOut')}
          variant="danger"
          loading={busy}
          onPress={() => signOut(false)}
        />
        <AppButton
          label={t('settings.signOutEverywhere')}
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
