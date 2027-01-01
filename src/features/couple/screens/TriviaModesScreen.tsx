import { View } from 'react-native';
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
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { QaBackdrop } from '../components/QaBackdrop';
import { TriviaHeader, TriviaTip } from '../components/TriviaStage';
import { TriviaMark } from '../components/TriviaMark';
import { JOURNAL_SERIF } from '../components/moments/momentUi';
import { PressScale } from '../components/moments/motion';
import { startTriviaRound } from '../api/triviaApi';
import { useTriviaBack } from '../hooks/useTriviaBack';
import { triviaKeys, useTriviaView } from '../hooks/useTrivia';
import type { TriviaMode, TriviaView } from '../model/trivia';

const MODES: {
  mode: TriviaMode;
  titleKey: string;
  captionKey: string;
  tipKey: string;
  recommended?: boolean;
}[] = [
  {
    mode: 'daily',
    titleKey: 'trivia.modeDaily',
    captionKey: 'trivia.modeDailyCaption',
    tipKey: 'trivia.modeDailyTip',
    recommended: true,
  },
  {
    mode: 'battle',
    titleKey: 'trivia.modeBattle',
    captionKey: 'trivia.modeBattleCaption',
    tipKey: 'trivia.modeBattleTip',
  },
  {
    mode: 'memory',
    titleKey: 'trivia.modeMemory',
    captionKey: 'trivia.modeMemoryCaption',
    tipKey: 'trivia.modeMemoryTip',
  },
];

export function TriviaModesScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const leaveTrivia = useTriviaBack('home');
  const queryClient = useQueryClient();
  const view = useTriviaView().data ?? null;

  const startMutation = useMutation({
    mutationFn: startTriviaRound,
    onSuccess: (next: TriviaView) => {
      queryClient.setQueryData(triviaKeys.view, next);
      navigation.replace('TriviaQuiz');
    },
    onError: (error: unknown) =>
      toast.show(
        error instanceof AppError
          ? toUserMessage(error)
          : t('trivia.errorFallback'),
      ),
  });

  return (
    <Screen
      edges={['top', 'left', 'right', 'bottom']}
      backdrop={<QaBackdrop />}
      style={{ gap: theme.spacing.lg, paddingTop: theme.spacing.md }}
    >
      <TriviaHeader
        title={t('trivia.chooseMode')}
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
      <AppText
        style={{
          fontFamily: JOURNAL_SERIF,
          fontSize: 18,
          lineHeight: 26,
          color: theme.colors.textSecondary,
        }}
      >
        {t('trivia.homeRules')}
      </AppText>
      {MODES.map((item, index) => (
        <View
          key={item.mode}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingVertical: 8,
            borderTopWidth: index === 0 ? 0 : 1,
            borderTopColor:
              theme.mode === 'dark'
                ? 'rgba(255,255,255,0.08)'
                : 'rgba(44,36,32,0.08)',
          }}
        >
          <PressScale
            disabled={!view?.hasPartner || startMutation.isPending}
            onPress={() => startMutation.mutate({ mode: item.mode })}
            containerStyle={{ flex: 1 }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              opacity: !view?.hasPartner ? 0.55 : 1,
            }}
          >
            <TriviaMark name={item.mode} dark={theme.mode === 'dark'} />
            <View style={{ flex: 1, gap: 4 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <AppText variant="title">{t(item.titleKey)}</AppText>
                {item.recommended ? (
                  <AppText
                    style={{
                      color: '#8A6A12',
                      fontSize: 12,
                      lineHeight: 16,
                      fontWeight: '700',
                    }}
                  >
                    {t('trivia.recommended')}
                  </AppText>
                ) : null}
              </View>
              <AppText color={theme.colors.textSecondary}>
                {t(item.captionKey)}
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
            title={t(item.titleKey)}
            body={t(item.tipKey)}
          />
        </View>
      ))}
    </Screen>
  );
}
