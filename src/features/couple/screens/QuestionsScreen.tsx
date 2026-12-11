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
import { useCoupleStore } from '../store/useCoupleStore';

export function QuestionsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation();
  const canClose = navigation.canGoBack();
  const questionNumber = useCoupleStore(state => state.questionNumber);
  const streak = useCoupleStore(state => state.streak);
  const prompt = useCoupleStore(state => state.prompt);
  const partner = useCoupleStore(state => state.partner);
  const you = useCoupleStore(state => state.you);
  const partnerAnswer = useCoupleStore(state => state.partnerAnswer);
  const yourAnswer = useCoupleStore(state => state.yourAnswer);
  const answerSubmitted = useCoupleStore(state => state.answerSubmitted);
  const submitAnswer = useCoupleStore(state => state.submitAnswer);
  const addMemory = useCoupleStore(state => state.addMemory);
  const [draft, setDraft] = useState(yourAnswer);
  const reveal = useRef(new Animated.Value(answerSubmitted ? 1 : 0)).current;

  useEffect(() => {
    if (!answerSubmitted) {
      return;
    }
    Animated.timing(reveal, {
      toValue: 1,
      duration: 420,
      useNativeDriver: true,
    }).start();
  }, [answerSubmitted, reveal]);

  const submit = () => {
    const answer = draft.trim();
    if (answer.length === 0) {
      return;
    }
    submitAnswer(answer);
    addMemory({
      id: `mem-qa-${Date.now()}`,
      kind: 'qa',
      title: t('questions.memoryTitle', { number: questionNumber }),
      createdAt: new Date().toISOString(),
      note: answer,
    });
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
        value={draft}
        onChangeText={setDraft}
        editable={!answerSubmitted}
        placeholder={t('questions.answerPlaceholder')}
      />
      <AppButton
        label={
          answerSubmitted
            ? t('questions.unlockedButton')
            : t('questions.submitButton')
        }
        disabled={answerSubmitted || draft.trim().length === 0}
        onPress={submit}
      />
      {answerSubmitted ? (
        <Animated.View style={{ opacity: reveal, gap: theme.spacing.md }}>
          <SoftCard style={{ backgroundColor: partnerWash }}>
            <AppText variant="label" color={theme.colors.lavender}>
              {partner}
            </AppText>
            <AppText>{partnerAnswer}</AppText>
          </SoftCard>
          <SoftCard style={{ backgroundColor: yoursWash }}>
            <AppText variant="label" color={theme.colors.primary}>
              {you}
            </AppText>
            <AppText>{yourAnswer || draft}</AppText>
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
