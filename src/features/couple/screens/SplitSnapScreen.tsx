import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import {
  AppButton,
  AppText,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { formatNumber } from '../../../localization/formatting';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import { SplitPhotograph } from '../components/SplitPhotograph';
import type { SplitSnapView } from '../model/splitSnap';
import {
  resetSplitSnap,
  setSplitSnapVault,
  startSplitSnap,
} from '../api/splitSnapApi';
import {
  splitSnapKeys,
  useSplitSnapSync,
  useSplitSnapView,
} from '../hooks/useSplitSnap';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { useCoupleStore } from '../store/useCoupleStore';

/**
 * Split Snap: today's shared theme, one photo from each partner, and a
 * reveal only after both halves are in. The partner can add theirs later.
 */
export function SplitSnapScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const partner = useCoupleStore(state => state.partner);
  const { home } = usePartnerHome();
  const displayPartner = home.data?.partnerName ?? partner;
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();

  useSplitSnapSync();
  const viewQuery = useSplitSnapView();
  const view = viewQuery.data ?? null;

  const applyView = (next: SplitSnapView) =>
    queryClient.setQueryData(splitSnapKeys.view, next);
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: splitSnapKeys.view });
    void queryClient.invalidateQueries({ queryKey: splitSnapKeys.timeline });
    void queryClient.invalidateQueries({ queryKey: splitSnapKeys.vault });
  };
  const onMutationError = (error: unknown) => {
    invalidate();
    toast.show(
      error instanceof AppError
        ? toUserMessage(error)
        : t('splitSnap.errorFallback'),
    );
  };

  const startMutation = useMutation({
    mutationFn: startSplitSnap,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const resetMutation = useMutation({
    mutationFn: resetSplitSnap,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const vaultMutation = useMutation({
    mutationFn: (input: { memoryId: string; saved: boolean }) =>
      setSplitSnapVault(input.memoryId, input.saved),
    onSuccess: () => invalidate(),
    onError: onMutationError,
  });

  const pendingAny =
    startMutation.isPending ||
    resetMutation.isPending ||
    vaultMutation.isPending;

  const frame = (children: React.ReactNode) => (
    <PlayFrame
      kicker={t('play.segments.fun')}
      title={t('play.tiles.splitSnap.title')}
    >
      {children}
    </PlayFrame>
  );

  if (!view) {
    return frame(
      <SoftCard>
        <AppText variant="label">{t('common.loading')}</AppText>
        {viewQuery.isError ? (
          <AppButton
            label={t('common.retry')}
            variant="outline"
            onPress={() => {
              void viewQuery.refetch();
            }}
          />
        ) : null}
      </SoftCard>,
    );
  }

  const wash = theme.mode === 'dark' ? '#35254E' : '#F6EEFC';
  const themeLine = t(`splitSnap.themes.${view.themeId}`);

  const openCamera = () => {
    const go = () => navigation.navigate('SplitSnapCamera');
    if (view.phase === 'open') {
      go();
      return;
    }
    startMutation.mutate(undefined, { onSuccess: go });
  };

  const statusLine =
    view.phase !== 'open'
      ? null
      : view.youSubmitted && !view.partnerSubmitted
      ? t('splitSnap.waitingPartner', { partner: displayPartner })
      : !view.youSubmitted && view.partnerSubmitted
      ? t('splitSnap.partnerPosted', { partner: displayPartner })
      : t('splitSnap.yourTurn');

  return frame(
    <>
      <SoftCard style={{ backgroundColor: wash }}>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('splitSnap.dailyChallenge')}
        </AppText>
        <AppText variant="title">{themeLine}</AppText>
        <AppText color={theme.colors.textSecondary}>
          {t('splitSnap.challengeHint')}
        </AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('splitSnap.roundsLine', {
            count: formatNumber(view.roundsPlayed),
          })}
        </AppText>
      </SoftCard>

      {!view.hasPartner ? (
        <SoftCard>
          <AppText color={theme.colors.textSecondary}>
            {t('splitSnap.noPartner')}
          </AppText>
        </SoftCard>
      ) : null}

      {view.phase === 'idle' ? (
        <SoftCard style={{ backgroundColor: wash }}>
          <AppText>{t('splitSnap.startHint')}</AppText>
          <AppButton
            label={t('splitSnap.captureButton')}
            disabled={!view.hasPartner || pendingAny}
            onPress={openCamera}
          />
        </SoftCard>
      ) : null}

      {view.phase === 'open' ? (
        <SoftCard style={{ backgroundColor: wash }}>
          <AppText variant="title">{t('splitSnap.anticipationTitle')}</AppText>
          {statusLine ? (
            <AppText color={theme.colors.textSecondary}>{statusLine}</AppText>
          ) : null}
          <SplitPhotograph
            yourUrl={view.yourPhotoUrl}
            partnerUrl={null}
            partnerName={displayPartner}
            partnerSealed={view.partnerSubmitted || view.youSubmitted}
          />
          {!view.youSubmitted ? (
            <AppButton
              label={t('splitSnap.captureButton')}
              disabled={pendingAny}
              onPress={openCamera}
            />
          ) : (
            <AppText color={theme.colors.textSecondary}>
              {t('splitSnap.asyncHint', { partner: displayPartner })}
            </AppText>
          )}
          <AppButton
            label={t('splitSnap.resetButton')}
            variant="ghost"
            disabled={pendingAny}
            onPress={() => resetMutation.mutate()}
          />
        </SoftCard>
      ) : null}

      {view.phase === 'revealed' ? (
        <SoftCard style={{ backgroundColor: wash }}>
          <AppText variant="title">{t('splitSnap.revealedTitle')}</AppText>
          <AppText color={theme.colors.textSecondary}>
            {t('splitSnap.revealedHint')}
          </AppText>
          <SplitPhotograph
            yourUrl={view.yourPhotoUrl}
            partnerUrl={view.partnerPhotoUrl}
            partnerName={displayPartner}
            partnerSealed={false}
          />
          {view.latestMemoryId ? (
            <AppButton
              label={
                view.latestFavorited
                  ? t('splitSnap.savedVault')
                  : t('splitSnap.saveVault')
              }
              variant="outline"
              disabled={pendingAny}
              onPress={() =>
                vaultMutation.mutate({
                  memoryId: view.latestMemoryId ?? '',
                  saved: !view.latestFavorited,
                })
              }
            />
          ) : null}
          <AppButton
            label={t('splitSnap.captureAgain')}
            disabled={!view.hasPartner || pendingAny}
            onPress={openCamera}
          />
        </SoftCard>
      ) : null}

      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('SplitSnapTimeline')}
          style={{
            flex: 1,
            backgroundColor: theme.colors.surface,
            borderRadius: theme.radius.lg,
            padding: theme.spacing.md,
          }}
        >
          <AppText variant="label">{t('splitSnap.timelineTitle')}</AppText>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('splitSnap.timelineHint')}
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('SplitSnapVault')}
          style={{
            flex: 1,
            backgroundColor: theme.colors.surface,
            borderRadius: theme.radius.lg,
            padding: theme.spacing.md,
          }}
        >
          <AppText variant="label">{t('splitSnap.vaultTitle')}</AppText>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('splitSnap.vaultCount', {
              count: formatNumber(view.vaultCount),
            })}
          </AppText>
        </Pressable>
      </View>
    </>,
  );
}
