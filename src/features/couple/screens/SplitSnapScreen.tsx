import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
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
import {
  formatNumber,
  formatPaddedNumber,
} from '../../../localization/formatting';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import { secondsUntil, type SplitSnapView } from '../model/splitSnap';
import { resetSplitSnap, startSplitSnap } from '../api/splitSnapApi';
import {
  splitSnapKeys,
  useSplitSnapSync,
  useSplitSnapView,
} from '../hooks/useSplitSnap';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { useCoupleStore } from '../store/useCoupleStore';

function SplitPair({
  frontUrl,
  backUrl,
  frontLabel,
  backLabel,
}: {
  frontUrl: string | null;
  backUrl: string | null;
  frontLabel: string;
  backLabel: string;
}) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
      {[
        { url: backUrl, label: backLabel },
        { url: frontUrl, label: frontLabel },
      ].map(side => (
        <View key={side.label} style={{ flex: 1, gap: theme.spacing.xs }}>
          {side.url ? (
            <Image
              source={{ uri: side.url }}
              style={{
                width: '100%',
                aspectRatio: 3 / 4,
                borderRadius: theme.radius.lg,
                backgroundColor: theme.colors.surfaceElevated,
              }}
            />
          ) : (
            <View
              style={{
                width: '100%',
                aspectRatio: 3 / 4,
                borderRadius: theme.radius.lg,
                backgroundColor: theme.colors.surfaceElevated,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText color={theme.colors.textSecondary}>—</AppText>
            </View>
          )}
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {side.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

/**
 * Split-snap: either partner opens a two-minute window, both capture a
 * rear photo and a front selfie, and the four photos reveal together.
 * The countdown is driven by the server deadline so both phones agree.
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

  const [nowMs, setNowMs] = useState(() => Date.now());

  const applyView = (next: SplitSnapView) =>
    queryClient.setQueryData(splitSnapKeys.view, next);
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: splitSnapKeys.view });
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

  const pendingAny = startMutation.isPending || resetMutation.isPending;
  const windowOpen = view?.phase === 'open';

  useEffect(() => {
    if (!windowOpen) {
      return undefined;
    }
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [windowOpen, view?.windowEndsAt]);

  const secondsLeft = windowOpen
    ? secondsUntil(view?.windowEndsAt ?? null, nowMs)
    : 0;

  useEffect(() => {
    if (windowOpen && secondsLeft === 0) {
      invalidate();
    }
    // invalidate is stable enough for this expiry refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [windowOpen, secondsLeft]);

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
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = formatPaddedNumber(secondsLeft % 60);

  const statusLine = !windowOpen
    ? null
    : view.youSubmitted && !view.partnerSubmitted
    ? t('splitSnap.waitingPartner', { partner: displayPartner })
    : !view.youSubmitted && view.partnerSubmitted
    ? t('splitSnap.partnerPosted', { partner: displayPartner })
    : t('splitSnap.yourTurn');

  return frame(
    <>
      <SoftCard style={{ backgroundColor: wash }}>
        <AppText variant="label">
          {t('splitSnap.roundsLine', {
            count: formatNumber(view.roundsPlayed),
          })}
        </AppText>
      </SoftCard>

      {view.phase === 'idle' ? (
        <SoftCard style={{ backgroundColor: wash }}>
          <AppText>{t('splitSnap.startHint')}</AppText>
          {!view.hasPartner ? (
            <AppText color={theme.colors.textSecondary}>
              {t('splitSnap.noPartner')}
            </AppText>
          ) : null}
          <AppButton
            label={t('splitSnap.startButton')}
            disabled={!view.hasPartner || pendingAny}
            onPress={() => startMutation.mutate()}
          />
        </SoftCard>
      ) : null}

      {view.phase === 'open' ? (
        <SoftCard style={{ backgroundColor: wash }}>
          <AppText variant="display">{`${formatNumber(
            minutes,
          )}:${seconds}`}</AppText>
          <AppText>
            {t('splitSnap.windowLine', {
              time: `${formatNumber(minutes)}:${seconds}`,
            })}
          </AppText>
          {statusLine ? (
            <AppText color={theme.colors.textSecondary}>{statusLine}</AppText>
          ) : null}
          {view.youSubmitted ? (
            <SplitPair
              frontUrl={view.yourFrontUrl}
              backUrl={view.yourBackUrl}
              frontLabel={t('splitSnap.frontLabel')}
              backLabel={t('splitSnap.backLabel')}
            />
          ) : (
            <AppButton
              label={t('splitSnap.captureButton')}
              disabled={pendingAny || secondsLeft === 0}
              onPress={() => navigation.navigate('SplitSnapCamera')}
            />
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
          <AppText variant="label">{t('splitSnap.yourSplit')}</AppText>
          <SplitPair
            frontUrl={view.yourFrontUrl}
            backUrl={view.yourBackUrl}
            frontLabel={t('splitSnap.frontLabel')}
            backLabel={t('splitSnap.backLabel')}
          />
          <AppText variant="label">
            {t('splitSnap.partnerSplit', { partner: displayPartner })}
          </AppText>
          {view.partnerMissed ? (
            <AppText color={theme.colors.textSecondary}>
              {t('splitSnap.partnerMissed', { partner: displayPartner })}
            </AppText>
          ) : (
            <SplitPair
              frontUrl={view.partnerFrontUrl}
              backUrl={view.partnerBackUrl}
              frontLabel={t('splitSnap.frontLabel')}
              backLabel={t('splitSnap.backLabel')}
            />
          )}
          <AppButton
            label={t('splitSnap.startButton')}
            disabled={!view.hasPartner || pendingAny}
            onPress={() => startMutation.mutate()}
          />
          <AppButton
            label={t('splitSnap.resetButton')}
            variant="ghost"
            disabled={pendingAny}
            onPress={() => resetMutation.mutate()}
          />
        </SoftCard>
      ) : null}
    </>,
  );
}
