import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { AppError } from '../../../core/errors/AppError';
import { fetchCurrentUser, updateUserAvatar } from '../../../core/api/usersApi';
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
import {
  formatDistanceKm,
  isStaleLocation,
  lastUpdatedLabel,
} from '../../location/model/geo';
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
    (parent ?? navigation).navigate(screen);
  };

  const confirmUnlink = async () => {
    const agreed = await confirm({
      title: `Unlink from ${displayPartner}?`,
      message:
        'Your shared home closes right away on both phones. Location sharing stops, and your shared records, memories, and question history are removed. This cannot be undone.',
      confirmLabel: 'Unlink',
      destructive: true,
    });
    if (!agreed) {
      return;
    }
    setUnlinkBusy(true);
    try {
      await unlinkPartnerHome();
      await queryClient.invalidateQueries({ queryKey: vinylKeys.home });
      toast.show('You are unlinked. Create a new home whenever you are ready.');
    } catch (error) {
      toast.show(
        error instanceof AppError
          ? error.userMessage
          : 'Unlinking did not finish. Try again.',
      );
    } finally {
      setUnlinkBusy(false);
    }
  };

  const signOut = (everywhere: boolean) => {
    void (async () => {
      const agreed = await confirm({
        title: everywhere ? 'Sign out everywhere?' : 'Sign out?',
        message: everywhere
          ? 'Every signed-in device will be signed out right away.'
          : 'You can sign back in anytime.',
        confirmLabel: 'Sign out',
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
      toast.show('Your profile is still loading. Try again in a moment.');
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
      toast.show('Updated your photo.');
    } catch (error) {
      toast.show(
        error instanceof AppError
          ? error.userMessage
          : 'Your photo could not be updated. Try again.',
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
      toast.show('Your photo is removed.');
    } catch (error) {
      toast.show(
        error instanceof AppError
          ? error.userMessage
          : 'Your photo could not be removed. Try again.',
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
        toast.show('Location sharing is off.');
      } catch {
        toast.show('Location sharing is off on this phone.');
      } finally {
        setLocationBusy(false);
      }
      return;
    }
    if (!isLocationAvailable()) {
      toast.show('Update the app build to share location.');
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
            ? 'Location access is off in system Settings. Turn it on there, then switch sharing on.'
            : 'Allow location access to share your distance.',
        );
        return;
      }
      setSharingEnabled(true);
      toast.show('Location sharing is on.');
    } finally {
      setLocationBusy(false);
    }
  };

  const updatedAgo = lastUpdatedLabel(
    distanceView?.lastUpdatedAt ?? null,
    Date.now(),
  );
  const sharingStatus =
    distanceView?.sharing &&
    distanceView.partnerSharing &&
    distanceView.distanceKm != null
      ? `${
          isStaleLocation(distanceView.lastUpdatedAt, Date.now())
            ? 'Last known · '
            : ''
        }${formatDistanceKm(distanceView.distanceKm)}${
          distanceView.partnerCity
            ? ` · ${displayPartner} is in ${distanceView.partnerCity}`
            : ''
        }${updatedAgo ? ` · updated ${updatedAgo}` : ''}`
      : distanceView?.sharing
      ? `Waiting for ${displayPartner} to share their location.`
      : distanceView?.partnerSharing
      ? `${displayPartner} is sharing. Turn this on to see the distance.`
      : permissionAsked && !permissionGranted
      ? 'Location access is off. Turn it on in system Settings to share your distance.'
      : 'Your partner sees the distance between you while this is on.';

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
          you={displayYou}
          partner={displayPartner}
          yourPortrait={yourPortrait}
          partnerPortrait={partnerPortrait}
          yourImageUrl={home.data?.youAvatarUrl}
          partnerImageUrl={home.data?.partnerAvatarUrl}
          ringColor={profileWash}
          onEditOwn={changeOwnPhoto}
          onPartnerPress={() =>
            toast.show(`Only ${displayPartner} can change that photo.`)
          }
        />
        <AppText variant="caption" color={ui.colors.textSecondary}>
          {`Tap your photo to change it. ${displayPartner}'s photo stays theirs.`}
        </AppText>
        {home.data?.youAvatarUrl ? (
          <AppButton
            label="Remove photo"
            variant="ghost"
            loading={photoBusy}
            onPress={removeOwnPhoto}
          />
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
      {locationEnabled ? (
        <SoftCard>
          <AppText variant="title">Location</AppText>
          <AppSwitch
            label="Share my location"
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
        {home.data?.status === 'linked' ? (
          <AppButton
            label={`Unlink from ${displayPartner}`}
            variant="danger"
            loading={unlinkBusy}
            disabled={busy}
            onPress={() => {
              void confirmUnlink();
            }}
          />
        ) : null}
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
