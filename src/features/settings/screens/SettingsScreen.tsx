import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import type { SettingsStackParamList } from '../../../app/navigation/navigationTypes';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { fetchCurrentUser, updateUserAvatar } from '../../../core/api/usersApi';
import {
  getEffectiveLanguage,
  getExplicitLanguage,
  LANGUAGE_NATIVE_LABELS,
} from '../../../localization/i18n';
import {
  formatDistanceKm as formatKm,
  formatRelativeTime,
} from '../../../localization/formatting';
import type { UserAccount } from '../../../core/api/apiTypes';
import { appConfig } from '../../../core/config/appConfig';
import { logAnalyticsEvent } from '../../../core/firebase/analytics';
import {
  AppText,
  Screen,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { useFeature } from '../../../core/features/featureFlags';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useAuthStore } from '../../auth/store/authStore';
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
import { coupleName } from '../../couple/model/googleWeather';
import { useCoupleStore } from '../../couple/store/useCoupleStore';
import {
  AccountAction,
  AccountPanel,
  AppearanceScene,
  CouplePrints,
  LanguageScene,
  LocationMap,
  PreferenceTile,
  SettingsFooter,
  SettingsSection,
  useSettingsInk,
  WidgetStrip,
} from '../components/SettingsPieces';
import { usePreferencesStore } from '../store/preferencesStore';

export function SettingsScreen() {
  const ui = useTheme();
  const ink = useSettingsInk();
  const responsive = useResponsive();
  const { t } = useTranslation();
  const theme = usePreferencesStore(state => state.theme);
  const you = useCoupleStore(state => state.you);
  const partner = useCoupleStore(state => state.partner);
  const portraits = useCoupleStore(state => state.portraits);
  const unlink = useCoupleStore(state => state.unlink);
  const toast = useToast();
  const { confirm } = useConfirm();
  const logout = useAuthStore(state => state.logout);
  const logoutEverywhere = useAuthStore(state => state.logoutEverywhere);
  const navigation =
    useNavigation<NativeStackNavigationProp<SettingsStackParamList>>();
  const [busy, setBusy] = useState(false);
  const [unlinkBusy, setUnlinkBusy] = useState(false);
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

  const open = (screen: 'ThemeStudio' | 'WidgetStack') => {
    const parent =
      navigation.getParent<NativeStackNavigationProp<CoupleStackParamList>>();
    const grandparent =
      parent?.getParent<NativeStackNavigationProp<CoupleStackParamList>>();
    (grandparent ?? parent ?? navigation).navigate(screen);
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
  const distance =
    distanceView?.sharing &&
    distanceView.partnerSharing &&
    distanceView.distanceKm != null
      ? `${formatKm(distanceView.distanceKm)} ${t('settings.distanceUnit')}`
      : null;
  const sharingStatus =
    distance && distanceView
      ? [
          isStaleLocation(distanceView.lastUpdatedAt, Date.now())
            ? t('settings.locationLastKnown')
            : '',
          distanceView.partnerCity
            ? t('settings.locationPartnerIn', {
                partner: displayPartner,
                city: distanceView.partnerCity,
              })
            : '',
          updatedAgo ? t('settings.locationUpdated', { time: updatedAgo }) : '',
        ]
          .filter(Boolean)
          .join(' · ')
      : distanceView?.sharing
      ? t('settings.locationWaitingForPartner', { partner: displayPartner })
      : distanceView?.partnerSharing
      ? t('settings.locationPartnerSharing', { partner: displayPartner })
      : permissionAsked && !permissionGranted
      ? t('settings.locationAccessOff')
      : t('settings.locationIdle');

  const contentWidth =
    Math.min(responsive.width, responsive.contentMaxWidth) -
    responsive.horizontalPadding * 2;
  const tileGap = 12;
  const tileWidth = Math.floor((contentWidth - tileGap) / 2);

  const explicitLanguage = getExplicitLanguage();
  const languageValue = explicitLanguage
    ? LANGUAGE_NATIVE_LABELS[explicitLanguage]
    : t('settings.languageSystem');
  const appearanceValue =
    theme === 'dark'
      ? t('settings.appearanceDark')
      : theme === 'light'
      ? t('settings.appearanceLight')
      : t('settings.appearanceSystem');

  return (
    <Screen
      edges={['top', 'left', 'right']}
      backdrop={<QaBackdrop />}
      tabBarInset
      style={{ gap: ui.spacing.xxl }}
    >
      <View>
        <View>
          <AppText variant="display" accessibilityRole="header">
            {t('settings.title')}
          </AppText>
          <AppText variant="body" color={ink.onWallpaper}>
            {t('settings.thisPhone')}
          </AppText>
        </View>
        <CouplePrints
          width={contentWidth}
          busy={photoBusy}
          you={{
            name: displayYou,
            portrait: yourPortrait,
            imageUrl: home.data?.youAvatarUrl,
            onPress: () => {
              void changeOwnPhoto();
            },
          }}
          partner={{
            name: displayPartner,
            portrait: partnerPortrait,
            imageUrl: home.data?.partnerAvatarUrl,
            onPress: () =>
              toast.show(
                t('settings.onlyPartnerPhoto', { partner: displayPartner }),
              ),
          }}
          caption={t('settings.tapPhotoCaption', { partner: displayPartner })}
          removeLabel={t('settings.removePhoto')}
          onRemove={
            home.data?.youAvatarUrl
              ? () => {
                  void removeOwnPhoto();
                }
              : undefined
          }
        />
      </View>
      <SettingsSection title={t('settings.sectionPreferences')}>
        <View style={{ flexDirection: 'row', gap: tileGap }}>
          <PreferenceTile
            width={tileWidth}
            title={t('settings.language')}
            value={languageValue}
            scene={
              <LanguageScene
                language={getEffectiveLanguage()}
                width={tileWidth}
              />
            }
            onPress={() => navigation.navigate('SettingsLanguage')}
          />
          <PreferenceTile
            width={tileWidth}
            title={t('settings.appearance')}
            value={appearanceValue}
            scene={<AppearanceScene width={tileWidth} />}
            onPress={() => navigation.navigate('SettingsAppearance')}
          />
        </View>
      </SettingsSection>
      {locationEnabled ? (
        <SettingsSection title={t('settings.sectionPrivacy')}>
          <LocationMap
            width={contentWidth}
            title={t('settings.shareMyLocation')}
            status={sharingStatus}
            distance={distance}
            enabled={sharingEnabled}
            disabled={locationBusy}
            onChange={next => {
              void toggleSharing(next);
            }}
          />
        </SettingsSection>
      ) : null}
      <SettingsSection title={t('settings.widgetTitle')}>
        <WidgetStrip
          kind="themes"
          title={t('settings.widgetThemes')}
          onPress={() => open('ThemeStudio')}
        />
        <WidgetStrip
          kind="stack"
          title={t('settings.widgetStack')}
          onPress={() => open('WidgetStack')}
        />
      </SettingsSection>
      <SettingsSection title={t('settings.accountTitle')}>
        <AccountPanel
          kicker={t('settings.signedInAs')}
          name={account?.name ?? you}
          email={account ? account.email : t('settings.accountNotLoaded')}
          role={
            account ? account.roles.join(', ') || t('settings.noRole') : null
          }
        >
          <AccountAction
            icon="logout"
            title={t('settings.signOut')}
            danger
            busy={busy}
            disabled={unlinkBusy}
            onPress={() => signOut(false)}
          />
          <AccountAction
            icon="logout"
            title={t('settings.signOutEverywhere')}
            disabled={busy || unlinkBusy}
            onPress={() => signOut(true)}
          />
          {home.data?.status === 'linked' ? (
            <AccountAction
              icon="unlink"
              title={t('settings.unlinkFrom', { partner: displayPartner })}
              danger
              busy={unlinkBusy}
              disabled={busy}
              onPress={() => {
                void confirmUnlink();
              }}
            />
          ) : null}
        </AccountPanel>
      </SettingsSection>
      <SettingsFooter label={`${appConfig.name} ${appConfig.version}`} />
    </Screen>
  );
}
