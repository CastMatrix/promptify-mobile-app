import { useEffect, useState, type ReactNode, Children } from 'react';
import { ActivityIndicator, Pressable, Switch, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import type { SettingsStackParamList } from '../../../app/navigation/navigationTypes';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { fetchCurrentUser, updateUserAvatar } from '../../../core/api/usersApi';
import {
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
  AppButton,
  AppText,
  Screen,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import {
  AppIcon,
  type IconName,
} from '../../../design-system/components/AppIcon';
import { Dimensions } from '../../../design-system/tokens/dimensions';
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
import { usePreferencesStore } from '../store/preferencesStore';

type SettingRowProps = {
  icon: IconName;
  iconColor: string;
  iconBg: string;
  title: string;
  subtitle?: string;
  value?: string;
  danger?: boolean;
  busy?: boolean;
  disabled?: boolean;
  switchValue?: boolean;
  switchDisabled?: boolean;
  onSwitchChange?: (next: boolean) => void;
  onPress?: () => void;
};

function SettingRow({
  icon,
  iconColor,
  iconBg,
  title,
  subtitle,
  value,
  danger = false,
  busy = false,
  disabled = false,
  switchValue,
  switchDisabled = false,
  onSwitchChange,
  onPress,
}: SettingRowProps) {
  const ui = useTheme();
  const content = (
    <>
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: iconBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppIcon name={icon} size="md" color={iconColor} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <AppText
          variant="label"
          color={danger ? '#DC2626' : ui.colors.text}
          numberOfLines={1}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText
            variant="caption"
            color={ui.colors.textSecondary}
            numberOfLines={2}
          >
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {busy ? (
        <ActivityIndicator size="small" color={ui.colors.primary} />
      ) : switchValue !== undefined ? (
        <Switch
          accessibilityLabel={title}
          value={switchValue}
          disabled={switchDisabled}
          onValueChange={next => onSwitchChange?.(next)}
          trackColor={{ false: ui.colors.border, true: ui.colors.accent }}
          thumbColor={ui.colors.surfaceElevated}
        />
      ) : (
        <>
          {value ? (
            <AppText variant="caption" color={ui.colors.textSecondary}>
              {value}
            </AppText>
          ) : null}
          {onPress ? (
            <AppIcon
              name="chevronRight"
              size="sm"
              color={ui.colors.textSecondary}
            />
          ) : null}
        </>
      )}
    </>
  );
  const style = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: ui.spacing.md,
    minHeight: Dimensions.touchTarget + 12,
    paddingHorizontal: ui.spacing.lg,
    paddingVertical: ui.spacing.md,
  };

  if (!onPress) {
    return <View style={style}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={[style, disabled ? { opacity: 0.55 } : null]}
    >
      {content}
    </Pressable>
  );
}

function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const ui = useTheme();
  const glassCardStyle = {
    backgroundColor:
      ui.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.55)',
    borderWidth: 1,
    borderColor:
      ui.mode === 'dark' ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)',
    shadowOpacity: 0,
    elevation: 0,
    padding: 0,
    gap: 0,
  };
  const rows = Children.toArray(children);
  return (
    <View style={{ gap: ui.spacing.sm }}>
      <AppText
        variant="label"
        color={ui.colors.textSecondary}
        style={{ letterSpacing: 0.6, textTransform: 'uppercase' }}
      >
        {title}
      </AppText>
      <SoftCard style={glassCardStyle}>
        {rows.map((row, index) => (
          <View key={index}>
            {index > 0 ? (
              <View
                style={{
                  height: 1,
                  marginLeft: ui.spacing.lg + 36 + ui.spacing.md,
                  backgroundColor: ui.colors.border,
                  opacity: 0.55,
                }}
              />
            ) : null}
            {row}
          </View>
        ))}
      </SoftCard>
    </View>
  );
}

export function SettingsScreen() {
  const ui = useTheme();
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
      <SettingsSection title={t('settings.sectionPreferences')}>
        <SettingRow
          icon="globe"
          iconColor="#8E54F8"
          iconBg="#EFE9FF"
          title={t('settings.language')}
          value={languageValue}
          onPress={() => navigation.navigate('SettingsLanguage')}
        />
        <SettingRow
          icon={theme === 'dark' ? 'moon' : 'sun'}
          iconColor={theme === 'dark' ? '#818CF8' : '#D97706'}
          iconBg={theme === 'dark' ? '#23265C' : '#FEF3C7'}
          title={t('settings.appearance')}
          value={appearanceValue}
          onPress={() => navigation.navigate('SettingsAppearance')}
        />
      </SettingsSection>
      {locationEnabled ? (
        <SettingsSection title={t('settings.sectionPrivacy')}>
          <SettingRow
            icon="pin"
            iconColor="#16A34A"
            iconBg="#E3F5EC"
            title={t('settings.shareMyLocation')}
            subtitle={sharingStatus}
            switchValue={sharingEnabled}
            switchDisabled={locationBusy}
            onSwitchChange={next => {
              void toggleSharing(next);
            }}
          />
        </SettingsSection>
      ) : null}
      <SettingsSection title={t('settings.widgetTitle')}>
        <SettingRow
          icon="palette"
          iconColor="#DB2777"
          iconBg="#FCE7F3"
          title={t('settings.widgetThemes')}
          onPress={() => open('ThemeStudio')}
        />
        <SettingRow
          icon="layers"
          iconColor="#4F46E5"
          iconBg="#EEF0FF"
          title={t('settings.widgetStack')}
          onPress={() => open('WidgetStack')}
        />
      </SettingsSection>
      <SettingsSection title={t('settings.accountTitle')}>
        {home.data?.status === 'linked' ? (
          <SettingRow
            icon="unlink"
            iconColor="#DC2626"
            iconBg="#FDECEC"
            title={t('settings.unlinkFrom', { partner: displayPartner })}
            danger
            busy={unlinkBusy}
            disabled={busy}
            onPress={() => {
              void confirmUnlink();
            }}
          />
        ) : null}
        <SettingRow
          icon="logout"
          iconColor="#DC2626"
          iconBg="#FDECEC"
          title={t('settings.signOut')}
          danger
          busy={busy}
          disabled={unlinkBusy}
          onPress={() => signOut(false)}
        />
        <SettingRow
          icon="logout"
          iconColor="#64748B"
          iconBg="#EEF2F7"
          title={t('settings.signOutEverywhere')}
          disabled={busy || unlinkBusy}
          onPress={() => signOut(true)}
        />
      </SettingsSection>
      <AppText variant="caption" align="center" color={ui.colors.textSecondary}>
        {`${appConfig.name} ${appConfig.version}`}
      </AppText>
    </Screen>
  );
}
