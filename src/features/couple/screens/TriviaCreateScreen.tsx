import { useState } from 'react';
import { TextInput, Vibration, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { AppText, Screen, useToast } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { QaBackdrop } from '../components/QaBackdrop';
import { GameButton, TriviaHeader, TriviaTip } from '../components/TriviaStage';
import { HAND_BOLD, JOURNAL_SERIF } from '../components/moments/momentUi';
import { PressScale } from '../components/moments/motion';
import { TriviaHeartPulse } from '../components/TriviaMark';
import { createTriviaQuestion } from '../api/triviaApi';
import { useTriviaBack } from '../hooks/useTriviaBack';
import { triviaKeys, useTriviaSync, useTriviaView } from '../hooks/useTrivia';
import { useCoupleStore } from '../store/useCoupleStore';
import type { TriviaView } from '../model/trivia';

const SPARKS = [
  'trivia.customSparkOne',
  'trivia.customSparkTwo',
  'trivia.customSparkThree',
  'trivia.customSparkFour',
] as const;

const TILES = [
  { light: '#F4ECFF', dark: '#32284C', ink: '#3C286C', glow: '#8E54F8' },
  { light: '#FFE8F1', dark: '#4A2C3A', ink: '#6E2844', glow: '#E36B92' },
  { light: '#E6F5FF', dark: '#243646', ink: '#1C4664', glow: '#3A8FBF' },
  { light: '#FFF4D4', dark: '#433820', ink: '#5C4210', glow: '#C8961A' },
] as const;

function tap() {
  Vibration.vibrate(18);
}

export function TriviaCreateScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const leaveTrivia = useTriviaBack('home');
  const queryClient = useQueryClient();
  const storePartner = useCoupleStore(state => state.partner);
  const { home } = usePartnerHome();
  const partner = home.data?.partnerName ?? storePartner;
  const view = useTriviaView().data ?? null;
  useTriviaSync();
  const { width, contentMaxWidth, horizontalPadding } = useResponsive();

  const [prompt, setPrompt] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [saved, setSaved] = useState(false);

  const trimmedPrompt = prompt.trim();
  const trimmedOptions = options.map(option => option.trim());
  const answersReady =
    trimmedOptions.every(option => option.length > 0) &&
    new Set(trimmedOptions).size === trimmedOptions.length;
  const canSave =
    Boolean(view?.hasPartner) && trimmedPrompt.length >= 4 && answersReady;

  const boardWidth = Math.min(width, contentMaxWidth) - horizontalPadding * 2;
  const tileGap = 10;
  const tileWidth = (boardWidth - tileGap) / 2;

  const customMutation = useMutation({
    mutationFn: createTriviaQuestion,
    onSuccess: (next: TriviaView) => {
      queryClient.setQueryData(triviaKeys.view, next);
      setSaved(true);
      tap();
    },
    onError: (error: unknown) =>
      toast.show(
        error instanceof AppError
          ? toUserMessage(error)
          : t('trivia.errorFallback'),
      ),
  });

  const resetDraft = () => {
    setPrompt('');
    setOptions(['', '', '', '']);
    setSaved(false);
  };

  if (saved) {
    return (
      <Screen
        edges={['top', 'left', 'right', 'bottom']}
        backdrop={<QaBackdrop />}
        style={{
          gap: theme.spacing.md,
          paddingTop: theme.spacing.md,
          justifyContent: 'center',
        }}
      >
        <TriviaHeader
          title={t('trivia.customCreateTitle')}
          backLabel={t('common.goBack')}
          onBack={leaveTrivia}
        />
        <View style={{ alignItems: 'center', gap: 14, paddingVertical: 36 }}>
          <TriviaHeartPulse size={52} />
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
            {t('trivia.customSavedFor', { partner })}
          </AppText>
          <AppText align="center" color={theme.colors.textSecondary}>
            {t('trivia.customSaved')}
          </AppText>
        </View>
        <GameButton label={t('trivia.customBackHome')} onPress={leaveTrivia} />
        <GameButton
          quiet
          label={t('trivia.customWriteAnother')}
          onPress={resetDraft}
        />
      </Screen>
    );
  }

  return (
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
        title={t('trivia.customCreateTitle')}
        backLabel={t('common.goBack')}
        onBack={leaveTrivia}
        trailing={
          <TriviaTip
            label={t('trivia.tipLabel')}
            title={t('trivia.customTitle')}
            body={t('trivia.customTip')}
          />
        }
      />
      <AppText
        style={{
          fontFamily: HAND_BOLD,
          fontSize: 34,
          lineHeight: 40,
          color: theme.colors.text,
          alignSelf: 'stretch',
        }}
      >
        {t('trivia.customCreateHeadline', { partner })}
      </AppText>
      <AppText
        style={{
          fontFamily: JOURNAL_SERIF,
          fontSize: 17,
          lineHeight: 24,
          color: theme.colors.textSecondary,
        }}
      >
        {t('trivia.customCreateHint', { partner })}
      </AppText>

      <Animated.View
        entering={FadeIn.duration(280)}
        style={{
          borderRadius: 28,
          backgroundColor: theme.mode === 'dark' ? '#1A1430' : '#2C2154',
          paddingHorizontal: 22,
          paddingTop: 18,
          paddingBottom: 20,
          gap: 10,
        }}
      >
        <AppText
          style={{
            color: '#F6D27A',
            fontSize: 13,
            lineHeight: 18,
            fontWeight: '700',
          }}
        >
          {t('trivia.customPreview')}
        </AppText>
        <TextInput
          accessibilityLabel={t('trivia.customPrompt')}
          value={prompt}
          onChangeText={setPrompt}
          placeholder={t('trivia.customQuestionPlaceholder')}
          placeholderTextColor="rgba(255,255,255,0.45)"
          multiline
          maxLength={180}
          style={{
            minHeight: 96,
            color: '#FFFFFF',
            fontFamily: JOURNAL_SERIF,
            fontSize: 24,
            lineHeight: 32,
            textAlignVertical: 'top',
            padding: 0,
          }}
        />
        <AppText style={{ color: 'rgba(255,255,255,0.62)' }}>
          {`${trimmedPrompt.length}/180`}
        </AppText>
      </Animated.View>

      <AppText variant="label">{t('trivia.customSpark')}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {SPARKS.map(key => {
          const spark = t(key);
          const selected = prompt === spark;
          return (
            <PressScale
              key={key}
              onPress={() => {
                tap();
                setPrompt(spark);
              }}
              style={{
                borderRadius: 999,
                paddingHorizontal: 12,
                paddingVertical: 8,
                backgroundColor: selected
                  ? theme.colors.primary
                  : theme.mode === 'dark'
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(255,255,255,0.55)',
              }}
            >
              <AppText
                style={{
                  color: selected ? '#FFFFFF' : theme.colors.text,
                  fontSize: 13,
                  lineHeight: 18,
                  fontWeight: '600',
                }}
              >
                {spark}
              </AppText>
            </PressScale>
          );
        })}
      </View>

      <AppText variant="label">{t('trivia.customAnswersTitle')}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tileGap }}>
        {options.map((option, index) => {
          const look = TILES[index] ?? TILES[0];
          const filled = option.trim().length > 0;
          const letter = String.fromCharCode(65 + index);
          return (
            <Animated.View
              key={letter}
              entering={FadeInDown.delay(index * 70).duration(280)}
              style={{ width: tileWidth }}
            >
              <View
                style={{
                  minHeight: 92,
                  borderRadius: 22,
                  padding: 12,
                  backgroundColor:
                    theme.mode === 'dark' ? look.dark : look.light,
                  borderWidth: filled ? 2 : 0,
                  borderColor: look.glow,
                  gap: 8,
                }}
              >
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: look.glow,
                  }}
                >
                  <AppText
                    style={{
                      color: '#FFFFFF',
                      fontSize: 13,
                      lineHeight: 16,
                      fontWeight: '700',
                    }}
                  >
                    {letter}
                  </AppText>
                </View>
                <TextInput
                  accessibilityLabel={t('trivia.customOption', {
                    number: index + 1,
                  })}
                  value={option}
                  onChangeText={text =>
                    setOptions(current =>
                      current.map((entry, entryIndex) =>
                        entryIndex === index ? text : entry,
                      ),
                    )
                  }
                  placeholder={t('trivia.customAnswerPlaceholder')}
                  placeholderTextColor={
                    theme.mode === 'dark'
                      ? 'rgba(255,255,255,0.45)'
                      : 'rgba(60,40,70,0.45)'
                  }
                  maxLength={80}
                  style={{
                    color: theme.mode === 'dark' ? '#F7F1EA' : look.ink,
                    fontSize: 15,
                    lineHeight: 20,
                    fontWeight: '600',
                    padding: 0,
                  }}
                />
              </View>
            </Animated.View>
          );
        })}
      </View>

      {!canSave ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {trimmedPrompt.length < 4
            ? t('trivia.customNeedQuestion')
            : t('trivia.customNeedAnswers')}
        </AppText>
      ) : null}

      <GameButton
        label={t('trivia.customSave')}
        disabled={!canSave || customMutation.isPending}
        onPress={() =>
          customMutation.mutate({
            prompt: trimmedPrompt,
            options: trimmedOptions,
          })
        }
      />
    </Screen>
  );
}
