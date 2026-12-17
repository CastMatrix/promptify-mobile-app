import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  AppButton,
  AppInput,
  AppText,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { formatNumber } from '../../../localization/formatting';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import {
  WATCH_PLATFORMS,
  type WatchPartyView,
  type WatchPlatformName,
} from '../model/watchParty';
import {
  resetWatchParty,
  setWatchReady,
  setWatchShow,
  startWatchCountdown,
} from '../api/watchPartyApi';
import {
  watchPartyKeys,
  useWatchPartySync,
  useWatchPartyView,
} from '../hooks/useWatchParty';
import { useCoupleStore } from '../store/useCoupleStore';

export function WatchPartyScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const partner = useCoupleStore(state => state.partner);

  useWatchPartySync();
  const viewQuery = useWatchPartyView();
  const view = viewQuery.data ?? null;

  const applyView = (next: WatchPartyView) =>
    queryClient.setQueryData(watchPartyKeys.view, next);
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: watchPartyKeys.view });
  const onMutationError = (error: unknown) => {
    invalidate();
    toast.show(
      error instanceof AppError
        ? toUserMessage(error)
        : t('watchParty.errorFallback'),
    );
  };

  const showMutation = useMutation({
    mutationFn: setWatchShow,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const readyMutation = useMutation({
    mutationFn: setWatchReady,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const startMutation = useMutation({
    mutationFn: startWatchCountdown,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const resetMutation = useMutation({
    mutationFn: resetWatchParty,
    onSuccess: applyView,
    onError: onMutationError,
  });

  const pendingAny =
    showMutation.isPending ||
    readyMutation.isPending ||
    startMutation.isPending ||
    resetMutation.isPending;

  const serverTitle = view?.title ?? '';
  const [draftTitle, setDraftTitle] = useState(serverTitle);
  useEffect(() => {
    setDraftTitle(serverTitle);
  }, [serverTitle]);

  // Local tick while counting so both phones flip to PLAY together, even
  // before the next server push lands.
  const [nowMs, setNowMs] = useState(() => Date.now());
  const serverPhase = view?.phase ?? 'idle';
  useEffect(() => {
    if (serverPhase !== 'counting') {
      return undefined;
    }
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 100);
    return () => clearInterval(timer);
  }, [serverPhase]);

  if (!view) {
    return (
      <PlayFrame
        kicker={t('play.segments.trip')}
        title={t('play.tiles.watchParty.title')}
      >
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
        </SoftCard>
      </PlayFrame>
    );
  }

  const startsAtMs = view.startsAt ? Date.parse(view.startsAt) : null;
  const displayPhase =
    view.phase === 'counting' && startsAtMs !== null && nowMs >= startsAtMs
      ? 'playing'
      : view.phase;
  const maxSeconds = Math.max(1, Math.ceil(view.countdownMs / 1000));
  const remainingSeconds =
    startsAtMs !== null
      ? Math.min(
          maxSeconds,
          Math.max(1, Math.ceil((startsAtMs - nowMs) / 1000)),
        )
      : maxSeconds;
  const isIdle = displayPhase === 'idle';
  const trimmedDraft = draftTitle.trim();
  const titleDirty = isIdle && trimmedDraft !== view.title;

  const commitTitle = () => {
    if (titleDirty) {
      showMutation.mutate({ platform: view.platform, title: trimmedDraft });
    }
  };

  const pickPlatform = (platform: WatchPlatformName) => {
    if (isIdle && platform !== view.platform) {
      showMutation.mutate({ platform, title: trimmedDraft });
    }
  };

  const startNow = () => {
    if (titleDirty) {
      // Save the picked title first so the countdown opens on the right show.
      showMutation.mutate(
        { platform: view.platform, title: trimmedDraft },
        { onSuccess: () => startMutation.mutate() },
      );
      return;
    }
    startMutation.mutate();
  };

  const headline =
    displayPhase === 'playing'
      ? t('watchParty.playHeadline')
      : displayPhase === 'counting'
      ? formatNumber(remainingSeconds)
      : t('watchParty.readyHeadline');

  const readyCaption = !isIdle
    ? null
    : view.youReady && view.partnerReady
    ? t('watchParty.bothReady')
    : view.youReady
    ? t('watchParty.waitingForPartner', { partner })
    : view.partnerReady
    ? t('watchParty.partnerReady', { partner })
    : null;

  const showLabel = `${view.platform}${view.title ? ` • ${view.title}` : ''}`;

  const readyPill = (label: string, ready: boolean) => (
    <View
      style={{
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        borderColor: ready ? theme.colors.primary : theme.colors.border,
        backgroundColor: ready ? theme.colors.surface : undefined,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      }}
    >
      <AppText variant="label" color={ready ? theme.colors.primary : undefined}>
        {ready ? `${label} ✓` : label}
      </AppText>
    </View>
  );

  return (
    <PlayFrame
      kicker={t('play.segments.trip')}
      title={t('play.tiles.watchParty.title')}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {WATCH_PLATFORMS.map(platform => (
          <AppButton
            key={platform}
            label={platform}
            variant={view.platform === platform ? 'primary' : 'outline'}
            fullWidth={false}
            disabled={!isIdle || pendingAny}
            onPress={() => pickPlatform(platform)}
          />
        ))}
      </View>
      <AppInput
        label={t('watchParty.showField')}
        value={draftTitle}
        onChangeText={setDraftTitle}
        onBlur={commitTitle}
        editable={isIdle && !pendingAny}
        maxLength={120}
        placeholder={t('watchParty.showPlaceholder')}
      />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {readyPill(t('battery.you'), view.youReady)}
        {readyPill(partner, view.partnerReady)}
      </View>
      <AppButton
        label={
          view.youReady
            ? t('watchParty.selfReady')
            : t('watchParty.markSelfReady')
        }
        variant={view.youReady ? 'secondary' : 'outline'}
        disabled={!isIdle || pendingAny}
        onPress={() => readyMutation.mutate(!view.youReady)}
      />
      {readyCaption ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {readyCaption}
        </AppText>
      ) : null}
      <View
        style={{
          minHeight: 140,
          borderRadius: theme.radius.xl,
          backgroundColor: theme.colors.primary,
          borderWidth: 6,
          borderColor: 'rgba(255,255,255,0.35)',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.spacing.xs,
          padding: theme.spacing.md,
        }}
      >
        <AppText variant="display" color={theme.colors.onPrimary}>
          {headline}
        </AppText>
        <AppText variant="caption" color={theme.colors.onPrimary}>
          {showLabel}
        </AppText>
      </View>
      <AppButton
        label={t('watchParty.startButton')}
        disabled={!isIdle || !view.youReady || !view.partnerReady || pendingAny}
        onPress={startNow}
      />
      <AppButton
        label={t('watchParty.replayButton')}
        variant="ghost"
        disabled={displayPhase === 'counting' || pendingAny}
        onPress={() => resetMutation.mutate()}
      />
    </PlayFrame>
  );
}
