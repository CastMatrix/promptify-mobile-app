import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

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
import type { TriviaView } from '../model/trivia';
import {
  answerTrivia,
  nextTrivia,
  resetTrivia,
  startTriviaRound,
} from '../api/triviaApi';
import { triviaKeys, useTriviaSync, useTriviaView } from '../hooks/useTrivia';
import { useCoupleStore } from '../store/useCoupleStore';

export function TriviaQuizScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const partner = useCoupleStore(state => state.partner);

  useTriviaSync();
  const viewQuery = useTriviaView();
  const view = viewQuery.data ?? null;

  const applyView = (next: TriviaView) =>
    queryClient.setQueryData(triviaKeys.view, next);
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: triviaKeys.view });
  const onMutationError = (error: unknown) => {
    invalidate();
    toast.show(
      error instanceof AppError
        ? toUserMessage(error)
        : t('trivia.errorFallback'),
    );
  };

  const startMutation = useMutation({
    mutationFn: startTriviaRound,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const answerMutation = useMutation({
    mutationFn: answerTrivia,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const nextMutation = useMutation({
    mutationFn: nextTrivia,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const resetMutation = useMutation({
    mutationFn: resetTrivia,
    onSuccess: applyView,
    onError: onMutationError,
  });

  const pendingAny =
    startMutation.isPending ||
    answerMutation.isPending ||
    nextMutation.isPending ||
    resetMutation.isPending;

  const frame = (children: React.ReactNode) => (
    <PlayFrame
      kicker={t('play.segments.fun')}
      title={t('play.tiles.trivia.title')}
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

  const quizWash = theme.mode === 'dark' ? '#2A2440' : '#F6F1FF';
  const revealed = view.phase === 'revealed' || view.phase === 'finished';
  const finished = view.phase === 'finished';
  const inRound = view.phase === 'answering' || view.phase === 'revealed';
  const question = view.question;

  const youRight =
    revealed &&
    view.correctIndex !== null &&
    view.yourAnswer === view.correctIndex;
  const partnerRight =
    revealed &&
    view.correctIndex !== null &&
    view.partnerAnswer === view.correctIndex;

  const verdict = !revealed
    ? null
    : youRight && partnerRight
    ? t('trivia.revealBoth')
    : youRight
    ? t('trivia.revealYou', { partner })
    : partnerRight
    ? t('trivia.revealPartner', { partner })
    : t('trivia.revealNone');

  const statusLine =
    view.phase !== 'answering'
      ? null
      : !view.youAnswered && !view.partnerAnswered
      ? t('trivia.yourTurn')
      : view.youAnswered && !view.partnerAnswered
      ? t('trivia.answeredWaiting', { partner })
      : !view.youAnswered && view.partnerAnswered
      ? t('trivia.partnerAnswered', { partner })
      : null;

  const finishedTitle =
    view.yourScore > view.partnerScore
      ? t('trivia.finishedWin')
      : view.yourScore < view.partnerScore
      ? t('trivia.finishedLose', { partner })
      : t('trivia.finishedTie');

  const allTimeLine = `${t('battery.you')} ${formatNumber(
    view.yourTotalScore,
  )} · ${partner} ${formatNumber(view.partnerTotalScore)}`;
  const roundLine = `${t('battery.you')} ${formatNumber(
    view.yourScore,
  )} · ${partner} ${formatNumber(view.partnerScore)}`;
  const progressFraction =
    view.totalQuestions > 0
      ? Math.min(
          1,
          (view.currentIndex + (revealed ? 1 : 0)) / view.totalQuestions,
        )
      : 0;

  return frame(
    <>
      <SoftCard style={{ backgroundColor: quizWash }}>
        <AppText variant="label">{t('trivia.allTime')}</AppText>
        <AppText variant="title">{allTimeLine}</AppText>
        {view.roundsPlayed > 0 ? (
          <AppText color={theme.colors.textSecondary}>
            {t('trivia.roundsPlayed', {
              count: formatNumber(view.roundsPlayed),
            })}
          </AppText>
        ) : null}
        {inRound || finished ? (
          <>
            <AppText color={theme.colors.textSecondary}>
              {`${t('trivia.thisRound')} — ${roundLine}`}
            </AppText>
            <View
              style={{
                height: 10,
                borderRadius: theme.radius.pill,
                backgroundColor: theme.colors.border,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${progressFraction * 100}%`,
                  height: '100%',
                  backgroundColor: theme.colors.lavender,
                }}
              />
            </View>
            <AppText color={theme.colors.textSecondary}>
              {t('trivia.progress', {
                current: formatNumber(
                  Math.min(view.currentIndex + 1, view.totalQuestions),
                ),
                total: formatNumber(view.totalQuestions),
              })}
            </AppText>
          </>
        ) : null}
      </SoftCard>

      {view.phase === 'idle' ? (
        <SoftCard style={{ backgroundColor: quizWash }}>
          <AppText>{t('trivia.startHint')}</AppText>
          {!view.hasPartner ? (
            <AppText color={theme.colors.textSecondary}>
              {t('trivia.noPartner')}
            </AppText>
          ) : null}
          <AppButton
            label={t('trivia.startRound')}
            disabled={!view.hasPartner || pendingAny}
            onPress={() => startMutation.mutate()}
          />
        </SoftCard>
      ) : finished ? (
        <>
          <SoftCard style={{ backgroundColor: quizWash }}>
            <AppText variant="title">{finishedTitle}</AppText>
            <AppText>
              {t('trivia.finalRound', {
                youScore: formatNumber(view.yourScore),
                partner,
                partnerScore: formatNumber(view.partnerScore),
              })}
            </AppText>
          </SoftCard>
          <AppButton
            label={t('trivia.playAgain')}
            disabled={pendingAny}
            onPress={() => startMutation.mutate()}
          />
          <AppButton
            label={t('trivia.resetRound')}
            variant="ghost"
            disabled={pendingAny}
            onPress={() => resetMutation.mutate()}
          />
        </>
      ) : question ? (
        <SoftCard style={{ backgroundColor: quizWash }}>
          {question.category ? (
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {question.category}
            </AppText>
          ) : null}
          <AppText variant="title">{question.prompt}</AppText>
          {statusLine ? (
            <AppText color={theme.colors.textSecondary}>{statusLine}</AppText>
          ) : null}
          {question.options.map((option, index) => {
            const isCorrect = revealed && view.correctIndex === index;
            const isYours = view.yourAnswer === index;
            const isPartners = revealed && view.partnerAnswer === index;
            return (
              <Pressable
                key={`${index}-${option}`}
                accessibilityRole="button"
                accessibilityState={{ disabled: revealed || view.youAnswered }}
                disabled={revealed || view.youAnswered || pendingAny}
                onPress={() => answerMutation.mutate(index)}
                style={{
                  minHeight: 48,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: theme.spacing.md,
                  borderRadius: theme.radius.lg,
                  backgroundColor: isCorrect
                    ? theme.colors.secondary
                    : isYours
                    ? theme.colors.primary
                    : theme.colors.surfaceElevated,
                }}
              >
                <AppText
                  color={
                    isYours && !isCorrect
                      ? theme.colors.onPrimary
                      : theme.colors.text
                  }
                >
                  {option}
                </AppText>
                {isPartners && !isYours ? (
                  <AppText variant="caption" color={theme.colors.textSecondary}>
                    {partner}
                  </AppText>
                ) : null}
              </Pressable>
            );
          })}
          {revealed && verdict ? (
            <>
              <AppText variant="label">{verdict}</AppText>
              {view.partnerAnswer !== null &&
              question.options[view.partnerAnswer] ? (
                <AppText color={theme.colors.textSecondary}>
                  {t('trivia.partnerPicked', {
                    partner,
                    answer: question.options[view.partnerAnswer],
                  })}
                </AppText>
              ) : null}
              <AppButton
                label={
                  view.youNext
                    ? t('trivia.nextWaiting', { partner })
                    : t('trivia.nextQuestion')
                }
                disabled={view.youNext || pendingAny}
                onPress={() => nextMutation.mutate()}
              />
            </>
          ) : null}
          <AppButton
            label={t('trivia.resetRound')}
            variant="ghost"
            disabled={pendingAny}
            onPress={() => resetMutation.mutate()}
          />
        </SoftCard>
      ) : null}
    </>,
  );
}
