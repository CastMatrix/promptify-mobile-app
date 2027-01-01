import { useEffect, useState } from 'react';
import { Image, Vibration, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppText, Screen, useToast } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { formatNumber } from '../../../localization/formatting';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { QaBackdrop } from '../components/QaBackdrop';
import {
  AnswerTile,
  FinishStage,
  GameButton,
  QuestionCard,
  TriviaHeader,
  TriviaTip,
  VerdictCard,
} from '../components/TriviaStage';
import { TriviaHeartPulse, TriviaMark } from '../components/TriviaMark';
import type { TriviaView } from '../model/trivia';
import {
  answerTrivia,
  nextTrivia,
  resetTrivia,
  startTriviaRound,
} from '../api/triviaApi';
import { useTriviaBack } from '../hooks/useTriviaBack';
import { triviaKeys, useTriviaSync, useTriviaView } from '../hooks/useTrivia';
import { useCoupleStore } from '../store/useCoupleStore';

function tap() {
  Vibration.vibrate(18);
}

export function TriviaQuizScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const leaveTrivia = useTriviaBack('home');
  const queryClient = useQueryClient();
  const storePartner = useCoupleStore(state => state.partner);
  const { home } = usePartnerHome();
  const partner = home.data?.partnerName ?? storePartner;
  const youName = home.data?.youName ?? t('battery.you');
  const { width, contentMaxWidth, horizontalPadding } = useResponsive();
  const [picked, setPicked] = useState<number | null>(null);

  useTriviaSync();
  const viewQuery = useTriviaView();
  const view = viewQuery.data ?? null;

  const applyView = (next: TriviaView) =>
    queryClient.setQueryData(triviaKeys.view, next);
  const onMutationError = (error: unknown) => {
    void queryClient.invalidateQueries({ queryKey: triviaKeys.view });
    toast.show(
      error instanceof AppError
        ? toUserMessage(error)
        : t('trivia.errorFallback'),
    );
  };

  const answerMutation = useMutation({
    mutationFn: answerTrivia,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const nextMutation = useMutation({
    mutationFn: nextTrivia,
    onSuccess: next => {
      setPicked(null);
      applyView(next);
    },
    onError: onMutationError,
  });
  const resetMutation = useMutation({
    mutationFn: resetTrivia,
    onSuccess: next => {
      applyView(next);
      navigation.popTo('TriviaHome');
    },
    onError: onMutationError,
  });
  const startMutation = useMutation({
    mutationFn: startTriviaRound,
    onSuccess: next => {
      setPicked(null);
      applyView(next);
    },
    onError: onMutationError,
  });

  const pendingAny =
    answerMutation.isPending ||
    nextMutation.isPending ||
    resetMutation.isPending ||
    startMutation.isPending;

  useEffect(() => {
    setPicked(null);
  }, [view?.currentIndex, view?.phase]);

  useEffect(() => {
    if (view?.phase === 'idle') {
      navigation.popTo('TriviaHome');
    }
  }, [navigation, view?.phase]);

  const progress = useSharedValue(0);
  useEffect(() => {
    const total = view?.totalQuestions ?? 0;
    const current = view?.currentIndex ?? 0;
    progress.value = withTiming(total > 0 ? (current + 1) / total : 0, {
      duration: 420,
    });
  }, [progress, view?.currentIndex, view?.totalQuestions]);
  const progressStyle = useAnimatedStyle(() => ({
    width: `${Math.max(8, progress.value * 100)}%`,
  }));

  const boardWidth = Math.min(width, contentMaxWidth) - horizontalPadding * 2;
  const tileGap = 10;
  const tileWidth = (boardWidth - tileGap) / 2;

  const frame = (children: React.ReactNode) => (
    <Screen
      edges={['top', 'left', 'right', 'bottom']}
      backdrop={<QaBackdrop />}
      style={{
        gap: theme.spacing.md,
        paddingTop: theme.spacing.md,
        paddingBottom: theme.spacing.xl,
      }}
    >
      <TriviaHeader
        title={t('play.tiles.trivia.title')}
        backLabel={t('common.goBack')}
        onBack={leaveTrivia}
        trailing={
          view?.question ? (
            <TriviaTip
              label={t('trivia.tipLabel')}
              title={t('trivia.howToPlay')}
              body={`${t('trivia.quizSecretTip')} ${
                view.question.role === 'guesser'
                  ? t('trivia.quizGuessTip')
                  : view.question.role === 'subject'
                  ? t('trivia.quizSubjectTip')
                  : t('trivia.quizSharedTip')
              }`}
            />
          ) : (
            <TriviaTip
              label={t('trivia.tipLabel')}
              title={t('trivia.howToPlay')}
              body={t('trivia.homeRules')}
            />
          )
        }
      />
      {children}
    </Screen>
  );

  if (!view || !view.question) {
    return frame(
      <AppText color={theme.colors.textSecondary}>
        {t('common.loading')}
      </AppText>,
    );
  }

  const question = view.question;
  const revealed = view.phase === 'revealed' || view.phase === 'finished';
  const finished = view.phase === 'finished';
  const waiting = view.phase === 'answering' && view.youAnswered;
  const prompt = question.prompt
    .replace(/your partner's/gi, `${partner}'s`)
    .replace(/your partner/gi, partner);
  const hint =
    question.role === 'guesser'
      ? t('trivia.guessHint')
      : question.role === 'subject'
      ? t('trivia.subjectHint')
      : t('trivia.sharedHint');

  const resultMessage =
    view.yourScore >= 5
      ? t('trivia.resultPerfect')
      : view.yourScore >= 4
      ? t('trivia.resultHigh')
      : view.yourScore >= 3
      ? t('trivia.resultMid')
      : t('trivia.resultLow');

  const yourRevealLabel =
    question.role === 'guesser'
      ? t('trivia.yourGuess')
      : t('trivia.yourAnswer');
  const partnerRevealLabel =
    question.role === 'subject'
      ? t('trivia.partnerGuess', { partner })
      : t('trivia.partnerActual', { partner });

  if (finished) {
    return frame(
      <>
        <FinishStage
          title={resultMessage}
          line={t('trivia.finalRound', {
            youScore: formatNumber(view.yourScore),
            partner,
            partnerScore: formatNumber(view.partnerScore),
          })}
        />
        <VerdictCard
          title={t('trivia.matchedLine', {
            count: formatNumber(view.matchedCount),
          })}
          detail={t('trivia.differedLine', {
            count: formatNumber(view.differedCount),
          })}
        />
        <GameButton
          label={t('trivia.playAgain')}
          disabled={pendingAny}
          onPress={() =>
            startMutation.mutate({
              mode: view.mode,
              category: view.category || undefined,
            })
          }
        />
        <GameButton
          quiet
          label={t('trivia.resetRound')}
          disabled={pendingAny}
          onPress={() => resetMutation.mutate()}
        />
      </>,
    );
  }

  if (waiting && !view.partnerAnswered) {
    return frame(
      <View style={{ alignItems: 'center', gap: 16, paddingTop: 24 }}>
        <AppText variant="headline" align="center">
          {t('trivia.waitingTitle')}
        </AppText>
        <AppText align="center" color={theme.colors.textSecondary}>
          {t('trivia.waitingSubtitle')}
        </AppText>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 16,
            marginTop: 12,
          }}
        >
          <PartnerFace
            name={youName}
            photoUrl={home.data?.youAvatarUrl ?? null}
            caption={t('trivia.submitted')}
          />
          <TriviaHeartPulse size={28} />
          <PartnerFace
            name={partner}
            photoUrl={home.data?.partnerAvatarUrl ?? null}
            caption={t('trivia.thinking')}
          />
        </View>
        <GameButton
          quiet
          label={t('trivia.resetRound')}
          disabled={pendingAny}
          onPress={() => resetMutation.mutate()}
        />
      </View>,
    );
  }

  return frame(
    <>
      <View style={{ gap: 8 }}>
        <AppText
          variant="caption"
          color={theme.colors.textSecondary}
          align="center"
        >
          {t('trivia.progress', {
            current: formatNumber(view.currentIndex + 1).padStart(2, '0'),
            total: formatNumber(view.totalQuestions).padStart(2, '0'),
          })}
        </AppText>
        <View
          style={{
            height: 8,
            borderRadius: 999,
            backgroundColor:
              theme.mode === 'dark'
                ? 'rgba(255,255,255,0.12)'
                : 'rgba(142,84,248,0.16)',
            overflow: 'hidden',
          }}
        >
          <Animated.View
            style={[
              {
                height: '100%',
                borderRadius: 999,
                backgroundColor: theme.colors.primary,
              },
              progressStyle,
            ]}
          />
        </View>
      </View>

      <View style={{ alignItems: 'center' }}>
        <TriviaMark
          name={revealed ? (view.matched ? 'hearts' : 'together') : 'heart'}
          size={56}
          dark={theme.mode === 'dark'}
        />
      </View>

      <QuestionCard
        category={
          question.category
            ? t(`trivia.category.${question.category}`, {
                defaultValue: question.category,
              })
            : ''
        }
        prompt={prompt}
        step={t('trivia.progress', {
          current: formatNumber(view.currentIndex + 1),
          total: formatNumber(view.totalQuestions),
        })}
      />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        <AppText
          align="center"
          color={theme.colors.textSecondary}
          style={{ flexShrink: 1 }}
        >
          {hint}
        </AppText>
        <TriviaTip
          label={t('trivia.tipLabel')}
          title={t('trivia.howToPlay')}
          body={
            question.role === 'guesser'
              ? t('trivia.quizGuessTip')
              : question.role === 'subject'
              ? t('trivia.quizSubjectTip')
              : t('trivia.quizSharedTip')
          }
        />
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tileGap }}>
        {question.options.map((option, index) => {
          const isYours = (revealed ? view.yourAnswer : picked) === index;
          const isPartners = revealed && view.partnerAnswer === index;
          const marks: string[] = [];
          if (revealed && view.yourAnswer === index) {
            marks.push(t('battery.you'));
          }
          if (isPartners) {
            marks.push(partner);
          }
          return (
            <AnswerTile
              key={`${index}-${option}`}
              index={index}
              option={option}
              width={tileWidth}
              dimmed={revealed && view.yourAnswer !== index && !isPartners}
              locked={revealed || view.youAnswered || pendingAny}
              selected={isYours}
              correct={revealed && view.correctIndex === index}
              wrong={revealed && view.yourAnswer === index && !view.matched}
              marks={marks}
              onPress={() => {
                tap();
                setPicked(index);
              }}
            />
          );
        })}
      </View>

      {!revealed ? (
        <GameButton
          label={t('trivia.lockAnswer')}
          disabled={picked === null || pendingAny || view.youAnswered}
          onPress={() => {
            if (picked === null) {
              return;
            }
            tap();
            answerMutation.mutate(picked);
          }}
        />
      ) : (
        <>
          <VerdictCard
            title={
              view.matched
                ? t('trivia.sameBrain')
                : t('trivia.differentAnswers')
            }
            detail={
              view.yourAnswer !== null && view.partnerAnswer !== null
                ? `${yourRevealLabel}: ${
                    question.options[view.yourAnswer] ?? ''
                  }\n${partnerRevealLabel}: ${
                    question.options[view.partnerAnswer] ?? ''
                  }${view.revealNote ? `\n${view.revealNote}` : ''}`
                : view.revealNote ?? undefined
            }
          />
          <GameButton
            label={
              view.youNext
                ? t('trivia.nextWaiting', { partner })
                : t('trivia.nextQuestion')
            }
            disabled={view.youNext || pendingAny}
            onPress={() => nextMutation.mutate()}
          />
        </>
      )}
      <GameButton
        quiet
        label={t('trivia.resetRound')}
        disabled={pendingAny}
        onPress={() => resetMutation.mutate()}
      />
    </>,
  );
}

function PartnerFace({
  name,
  photoUrl,
  caption,
}: {
  name: string;
  photoUrl: string | null;
  caption: string;
}) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 6, width: 110 }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.mode === 'dark' ? '#3A2E58' : '#F4ECFF',
        }}
      >
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} style={{ width: 72, height: 72 }} />
        ) : (
          <AppText style={{ fontSize: 28, lineHeight: 34, fontWeight: '700' }}>
            {name.trim().charAt(0).toUpperCase() || '?'}
          </AppText>
        )}
      </View>
      <AppText numberOfLines={1} style={{ fontWeight: '700' }}>
        {name}
      </AppText>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {caption}
      </AppText>
    </View>
  );
}
