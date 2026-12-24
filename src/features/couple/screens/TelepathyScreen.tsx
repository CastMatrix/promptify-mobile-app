import { useEffect, useState } from 'react';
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
import type { TelepathyView } from '../model/telepathy';
import {
  nextTelepathy,
  resetTelepathy,
  startTelepathy,
  submitTelepathy,
} from '../api/telepathyApi';
import {
  telepathyKeys,
  useTelepathySync,
  useTelepathyView,
} from '../hooks/useTelepathy';
import { useCoupleStore } from '../store/useCoupleStore';

const ANSWER_SECONDS = 10;

/**
 * Telepathy: one prompt, both partners secretly type the first word that
 * comes to mind against a 10-second timer, then the answers reveal. The
 * timer is local pressure only — the server reveals once both entries are
 * in, so a slow partner never breaks the round.
 */
export function TelepathyScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const partner = useCoupleStore(state => state.partner);

  useTelepathySync();
  const viewQuery = useTelepathyView();
  const view = viewQuery.data ?? null;

  const [draft, setDraft] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(ANSWER_SECONDS);

  const applyView = (next: TelepathyView) =>
    queryClient.setQueryData(telepathyKeys.view, next);
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: telepathyKeys.view });
  const onMutationError = (error: unknown) => {
    invalidate();
    toast.show(
      error instanceof AppError
        ? toUserMessage(error)
        : t('telepathy.errorFallback'),
    );
  };

  const startMutation = useMutation({
    mutationFn: startTelepathy,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const submitMutation = useMutation({
    mutationFn: submitTelepathy,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const nextMutation = useMutation({
    mutationFn: nextTelepathy,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const resetMutation = useMutation({
    mutationFn: resetTelepathy,
    onSuccess: applyView,
    onError: onMutationError,
  });

  const pendingAny =
    startMutation.isPending ||
    submitMutation.isPending ||
    nextMutation.isPending ||
    resetMutation.isPending;

  // Fresh draft + countdown whenever a new prompt is dealt.
  const promptKey = `${view?.phase ?? 'loading'}|${view?.prompt?.text ?? ''}|${
    view?.roundsPlayed ?? 0
  }`;
  useEffect(() => {
    setDraft('');
    setSecondsLeft(ANSWER_SECONDS);
  }, [promptKey]);

  const waitingOnMe = view?.phase === 'answering' && !view.youAnswered;
  useEffect(() => {
    if (!waitingOnMe) {
      return undefined;
    }
    const timer = setInterval(() => {
      setSecondsLeft(seconds => (seconds > 0 ? seconds - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [waitingOnMe, promptKey]);

  const frame = (children: React.ReactNode) => (
    <PlayFrame
      kicker={t('play.segments.fun')}
      title={t('play.tiles.telepathy.title')}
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

  const telepathyWash = theme.mode === 'dark' ? '#2A2440' : '#F6F1FF';
  const revealed = view.phase === 'revealed';
  const answering = view.phase === 'answering';

  const statusLine = !answering
    ? null
    : !view.youAnswered && !view.partnerAnswered
    ? t('telepathy.yourTurn')
    : view.youAnswered && !view.partnerAnswered
    ? t('telepathy.answeredWaiting', { partner })
    : !view.youAnswered && view.partnerAnswered
    ? t('telepathy.partnerAnswered', { partner })
    : null;

  const submitAnswer = () => {
    const entry = draft.trim();
    if (!entry || view.youAnswered || pendingAny) {
      return;
    }
    submitMutation.mutate(entry);
  };

  return frame(
    <>
      <SoftCard style={{ backgroundColor: telepathyWash }}>
        <AppText variant="label">
          {t('telepathy.matchesLine', { count: formatNumber(view.matches) })}
        </AppText>
        {view.roundsPlayed > 0 ? (
          <>
            <AppText color={theme.colors.textSecondary}>
              {t('telepathy.streakLine', {
                count: formatNumber(view.currentStreak),
              })}
            </AppText>
            <AppText color={theme.colors.textSecondary}>
              {t('telepathy.roundsPlayed', {
                count: formatNumber(view.roundsPlayed),
              })}
            </AppText>
          </>
        ) : null}
      </SoftCard>

      {view.phase === 'idle' ? (
        <SoftCard style={{ backgroundColor: telepathyWash }}>
          <AppText>{t('telepathy.startHint')}</AppText>
          {!view.hasPartner ? (
            <AppText color={theme.colors.textSecondary}>
              {t('telepathy.noPartner')}
            </AppText>
          ) : null}
          <AppButton
            label={t('telepathy.startButton')}
            disabled={!view.hasPartner || pendingAny}
            onPress={() => startMutation.mutate()}
          />
        </SoftCard>
      ) : view.prompt ? (
        <SoftCard style={{ backgroundColor: telepathyWash }}>
          {view.prompt.category ? (
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {view.prompt.category}
            </AppText>
          ) : null}
          <AppText variant="title">{view.prompt.text}</AppText>
          {statusLine ? (
            <AppText color={theme.colors.textSecondary}>{statusLine}</AppText>
          ) : null}

          {answering && !view.youAnswered ? (
            <>
              <AppText variant="display">{formatNumber(secondsLeft)}</AppText>
              {secondsLeft === 0 ? (
                <AppText color={theme.colors.textSecondary}>
                  {t('telepathy.timerUp')}
                </AppText>
              ) : null}
              <AppInput
                label={t('telepathy.answerField')}
                value={draft}
                onChangeText={setDraft}
                placeholder={t('telepathy.answerPlaceholder')}
                maxLength={60}
              />
              <AppButton
                label={t('telepathy.submitAnswer')}
                disabled={draft.trim().length === 0 || pendingAny}
                onPress={submitAnswer}
              />
            </>
          ) : null}

          {answering && view.youAnswered ? (
            <AppText variant="label">
              {t('telepathy.youLine', { entry: view.yourEntry ?? '—' })}
            </AppText>
          ) : null}

          {revealed ? (
            <>
              <AppText>
                {t('telepathy.youLine', { entry: view.yourEntry ?? '—' })}
              </AppText>
              <AppText>
                {t('telepathy.partnerLine', {
                  entry: view.partnerEntry ?? '—',
                })}
              </AppText>
              <AppText
                variant="label"
                color={
                  view.matched
                    ? theme.colors.primary
                    : theme.colors.textSecondary
                }
              >
                {view.matched
                  ? t('telepathy.matchBadge')
                  : t('telepathy.notMatch')}
              </AppText>
              <AppButton
                label={
                  view.youNext
                    ? t('telepathy.nextWaiting', { partner })
                    : t('telepathy.nextQuestion')
                }
                disabled={view.youNext || pendingAny}
                onPress={() => nextMutation.mutate()}
              />
            </>
          ) : null}

          <AppButton
            label={t('telepathy.resetRound')}
            variant="ghost"
            disabled={pendingAny}
            onPress={() => resetMutation.mutate()}
          />
        </SoftCard>
      ) : null}
    </>,
  );
}
