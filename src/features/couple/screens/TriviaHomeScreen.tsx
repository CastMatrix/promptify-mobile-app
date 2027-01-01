import { Image, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  AppIcon,
  AppText,
  Screen,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { formatNumber } from '../../../localization/formatting';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import triviaArt from '../../../assets/images/play-trivia1.png';
import { QaBackdrop } from '../components/QaBackdrop';
import { GameButton, TriviaHeader, TriviaTip } from '../components/TriviaStage';
import { FeelingRail } from '../components/FeelingRail';
import { TriviaMark } from '../components/TriviaMark';
import { HAND_BOLD, JOURNAL_SERIF } from '../components/moments/momentUi';
import { PressScale } from '../components/moments/motion';
import { startTriviaRound } from '../api/triviaApi';
import { useTriviaBack } from '../hooks/useTriviaBack';
import { triviaKeys, useTriviaSync, useTriviaView } from '../hooks/useTrivia';
import { type TriviaView } from '../model/trivia';

export function TriviaHomeScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const leaveTrivia = useTriviaBack('play');
  const queryClient = useQueryClient();
  const viewQuery = useTriviaView();
  const view = viewQuery.data ?? null;
  useTriviaSync();

  const applyView = (next: TriviaView) =>
    queryClient.setQueryData(triviaKeys.view, next);
  const onError = (error: unknown) =>
    toast.show(
      error instanceof AppError
        ? toUserMessage(error)
        : t('trivia.errorFallback'),
    );

  const startMutation = useMutation({
    mutationFn: startTriviaRound,
    onSuccess: next => {
      applyView(next);
      navigation.navigate('TriviaQuiz');
    },
    onError,
  });

  const inRound = view?.phase === 'answering' || view?.phase === 'revealed';
  const lastGame = view?.history[0];
  const streakLine =
    view && view.streak > 0
      ? t('trivia.streakValue', { count: formatNumber(view.streak) })
      : t('trivia.streakEmpty');
  const lastGameLine = lastGame
    ? `${formatNumber(lastGame.yourScore)} – ${formatNumber(
        lastGame.partnerScore,
      )} · ${t('trivia.matchedLine', {
        count: formatNumber(lastGame.matched),
      })}`
    : t('trivia.statsEmpty');

  return (
    <Screen
      edges={['top', 'left', 'right', 'bottom']}
      backdrop={<QaBackdrop />}
      style={{ gap: theme.spacing.lg, paddingTop: theme.spacing.md }}
    >
      <TriviaHeader
        title={t('play.tiles.trivia.title')}
        backLabel={t('common.goBack')}
        onBack={leaveTrivia}
        trailing={
          <TriviaTip
            label={t('trivia.tipLabel')}
            title={t('trivia.howToPlay')}
            body={t('trivia.homeRules')}
          />
        }
      />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <TriviaMark name="daily" size={48} dark={theme.mode === 'dark'} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="label">{t('trivia.streak')}</AppText>
          {view && view.streak > 0 ? (
            <AppText
              style={{
                fontSize: 28,
                lineHeight: 34,
                fontWeight: '700',
                color: theme.colors.text,
              }}
            >
              {streakLine}
            </AppText>
          ) : (
            <AppText color={theme.colors.textSecondary}>{streakLine}</AppText>
          )}
        </View>
        <TriviaTip
          label={t('trivia.tipLabel')}
          title={t('trivia.streak')}
          body={t('trivia.streakTip')}
        />
      </View>

      <View style={{ alignItems: 'center', gap: 8 }}>
        <Image
          source={triviaArt}
          style={{ width: 128, height: 128 }}
          resizeMode="contain"
        />
        <AppText
          align="center"
          style={{
            fontFamily: HAND_BOLD,
            fontSize: 36,
            lineHeight: 42,
            color: theme.colors.text,
            alignSelf: 'stretch',
          }}
        >
          {t('trivia.homeTitle')}
        </AppText>
        <AppText
          align="center"
          style={{
            fontFamily: JOURNAL_SERIF,
            fontSize: 18,
            lineHeight: 26,
            color: theme.colors.textSecondary,
          }}
        >
          {t('trivia.homeSubtitle')}
        </AppText>
        <AppText align="center" color={theme.colors.textSecondary}>
          {t('trivia.homeRules')}
        </AppText>
      </View>

      <GameButton
        label={inRound ? t('trivia.continueRound') : t('trivia.chooseMode')}
        disabled={!view?.hasPartner || startMutation.isPending}
        onPress={() => {
          if (inRound) {
            navigation.navigate('TriviaQuiz');
            return;
          }
          navigation.navigate('TriviaModes');
        }}
      />
      {view?.dailyDone && !inRound ? (
        <AppText align="center" color={theme.colors.textSecondary}>
          {t('trivia.dailyDone')}
        </AppText>
      ) : null}

      {!view?.hasPartner ? (
        <AppText align="center" color={theme.colors.textSecondary}>
          {t('trivia.noPartner')}
        </AppText>
      ) : null}

      <View style={{ gap: 12 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <AppText variant="label">{t('trivia.playFeeling')}</AppText>
          <TriviaTip
            label={t('trivia.tipLabel')}
            title={t('trivia.categories')}
            body={t('trivia.categoryTip')}
          />
        </View>
        <FeelingRail
          disabled={!view?.hasPartner || inRound || startMutation.isPending}
          dark={theme.mode === 'dark'}
          onPick={category =>
            startMutation.mutate({ mode: 'category', category })
          }
        />
      </View>

      <AppText color={theme.colors.textSecondary}>
        {`${t('trivia.stats')} · ${lastGameLine}`}
      </AppText>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <PressScale
          disabled={!view?.hasPartner}
          onPress={() => navigation.navigate('TriviaQuestions')}
          containerStyle={{ flex: 1 }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            opacity: !view?.hasPartner ? 0.55 : 1,
          }}
        >
          <TriviaMark name="letter" size={44} dark={theme.mode === 'dark'} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText style={{ fontWeight: '700' }}>
              {t('trivia.customTitle')}
            </AppText>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {view && view.customCount > 0
                ? t('trivia.customCount', { count: view.customCount })
                : t('trivia.customOpen')}
            </AppText>
          </View>
          <AppIcon
            name="chevronRight"
            size="md"
            color={theme.colors.textSecondary}
          />
        </PressScale>
        <TriviaTip
          label={t('trivia.tipLabel')}
          title={t('trivia.customTitle')}
          body={t('trivia.customTip')}
        />
      </View>
    </Screen>
  );
}
