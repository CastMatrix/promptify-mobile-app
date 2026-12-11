import { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import {
  AppButton,
  AppText,
  AppTextArea,
  Screen,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { QaBackdrop } from '../components/QaBackdrop';
import { SoftCard } from '../components/SoftCard';
import { useToast } from '../../../design-system/components/AppToast';
import {
  useAnswerDailyQuestion,
  useDailyQuestion,
} from '../hooks/useDailyQuestion';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { useCoupleStore } from '../store/useCoupleStore';

export function QuestionsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation();
  const canClose = navigation.canGoBack();
  const seedNumber = useCoupleStore(state => state.questionNumber);
  const seedStreak = useCoupleStore(state => state.streak);
  const seedPrompt = useCoupleStore(state => state.prompt);
  const seedPartner = useCoupleStore(state => state.partner);
  const seedYou = useCoupleStore(state => state.you);
  const toast = useToast();
  const { home } = usePartnerHome();
  const you = home.data?.youName ?? seedYou;
  const partner = home.data?.partnerName ?? seedPartner;
  const { data: question } = useDailyQuestion();
  const answerMutation = useAnswerDailyQuestion();
  const questionNumber = question?.number ?? seedNumber;
  const prompt = question?.prompt ?? seedPrompt;
  const streak = question?.streak ?? seedStreak;
  const submitted = question?.yourAnswer != null;
  const partnerAnswer = question?.partnerAnswer ?? null;
  const [draft, setDraft] = useState('');
  const reveal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!submitted) {
      return;
    }
    Animated.timing(reveal, {
      toValue: 1,
      duration: 420,
      useNativeDriver: true,
    }).start();
  }, [submitted, reveal]);

  const submit = async () => {
    const answer = draft.trim();
    if (answer.length === 0 || submitted) {
      return;
    }
    try {
      await answerMutation.mutateAsync({ answer });
    } catch {
      toast.show(t('questions.answerFailed'));
    }
  };

  const promptWash = theme.mode === 'dark' ? '#2A2440' : '#F6F1FF';
  const partnerWash = theme.mode === 'dark' ? '#2A2440' : '#F6F1FF';
  const yoursWash = theme.mode === 'dark' ? '#3A2428' : '#FFF1F0';

  return (
    <Screen edges={['top', 'left', 'right']} backdrop={<QaBackdrop />}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: theme.spacing.md,
        }}
      >
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('play.tiles.qa.title')}
          </AppText>
          <AppText variant="headline">
            {t('questions.headline', { number: questionNumber })}
          </AppText>
        </View>
        <View
          style={{
            alignItems: 'flex-end',
            gap: theme.spacing.sm,
          }}
        >
          {canClose ? (
            <AppButton
              label={t('common.close')}
              variant="ghost"
              fullWidth={false}
              onPress={() => navigation.goBack()}
            />
          ) : null}
          <View
            style={{
              backgroundColor: theme.colors.secondary,
              borderRadius: theme.radius.pill,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm,
            }}
          >
            <AppText variant="label" color={theme.colors.onSecondary}>
              {t('questions.streakPill', { days: streak })}
            </AppText>
          </View>
        </View>
      </View>
      <SoftCard style={{ backgroundColor: promptWash }}>
        <AppText variant="caption" color={theme.colors.lavender}>
          {t('questions.forBoth')}
        </AppText>
        <AppText variant="title">{prompt}</AppText>
      </SoftCard>
      <View style={{ gap: theme.spacing.xs }}>
        <AppText variant="title">{t('questions.yourAnswerTitle')}</AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('questions.unlockCaption', { partner })}
        </AppText>
      </View>
      <AppTextArea
        label={t('questions.answerFieldLabel', { name: you })}
        value={submitted ? question?.yourAnswer ?? draft : draft}
        onChangeText={setDraft}
        editable={!submitted}
        placeholder={t('questions.answerPlaceholder')}
      />
      <AppButton
        label={
          submitted
            ? t('questions.unlockedButton')
            : t('questions.submitButton')
        }
        disabled={
          submitted || draft.trim().length === 0 || answerMutation.isPending
        }
        onPress={() => {
          void submit();
        }}
      />
      {submitted ? (
        <Animated.View style={{ opacity: reveal, gap: theme.spacing.md }}>
          <SoftCard style={{ backgroundColor: partnerWash }}>
            <AppText variant="label" color={theme.colors.lavender}>
              {partner}
            </AppText>
            <AppText>
              {partnerAnswer ?? t('questions.waitingBody', { partner })}
            </AppText>
          </SoftCard>
          <SoftCard style={{ backgroundColor: yoursWash }}>
            <AppText variant="label" color={theme.colors.primary}>
              {you}
            </AppText>
            <AppText>{question?.yourAnswer ?? draft}</AppText>
          </SoftCard>
        </Animated.View>
      ) : (
        <SoftCard
          style={{
            minHeight: 180,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.colors.secondary,
            }}
          >
            <AppText variant="title">🔒</AppText>
          </View>
          <AppText variant="title" align="center">
            {t('questions.lockedTitle', { partner })}
          </AppText>
          <AppText align="center" color={theme.colors.textSecondary}>
            {t('questions.lockedBody')}
          </AppText>
        </SoftCard>
      )}
    </Screen>
  );
}
