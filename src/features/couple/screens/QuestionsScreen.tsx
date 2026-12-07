import { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';

import {
  AppButton,
  AppText,
  AppTextArea,
  Screen,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { SoftCard } from '../components/SoftCard';
import { useCoupleStore } from '../store/useCoupleStore';

export function QuestionsScreen() {
  const theme = useTheme();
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
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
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
      title: `Daily Question #${questionNumber}`,
      createdAt: new Date().toISOString(),
      note: answer,
    });
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: theme.spacing.sm,
        }}
      >
        <AppText variant="headline">{`Daily Question #${questionNumber}`}</AppText>
        <View
          style={{
            backgroundColor: theme.colors.secondary,
            borderRadius: theme.radius.pill,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm,
          }}
        >
          <AppText variant="label" color={theme.colors.onSecondary}>
            {`🔥 ${streak} Day Streak`}
          </AppText>
        </View>
      </View>
      <AppButton
        label="Weekly Couple Trivia"
        variant="secondary"
        onPress={() => {
          const parent =
            navigation.getParent<
              NativeStackNavigationProp<CoupleStackParamList>
            >();
          (parent ?? navigation).navigate('TriviaQuiz');
        }}
      />
      <SoftCard
        style={{
          backgroundColor:
            theme.mode === 'dark' ? theme.colors.surfaceElevated : '#F3EEFF',
        }}
      >
        <AppText variant="title">{prompt}</AppText>
      </SoftCard>
      <AppText variant="title">Your answer</AppText>
      <AppTextArea
        label={`What ${you} wants to say`}
        value={draft}
        onChangeText={setDraft}
        editable={!answerSubmitted}
        placeholder="Write the small thing you noticed"
      />
      <AppButton
        label="Submit & Unlock Answer"
        disabled={answerSubmitted || draft.trim().length === 0}
        onPress={submit}
      />
      <View style={{ minHeight: 160 }}>
        {answerSubmitted ? (
          <Animated.View style={{ opacity: reveal, gap: theme.spacing.md }}>
            <SoftCard>
              <AppText variant="label" color={theme.colors.lavender}>
                {`${partner}'s answer`}
              </AppText>
              <AppText>{partnerAnswer}</AppText>
            </SoftCard>
            <SoftCard>
              <AppText variant="label">{`${you}'s answer`}</AppText>
              <AppText>{yourAnswer || draft}</AppText>
            </SoftCard>
          </Animated.View>
        ) : (
          <SoftCard style={{ minHeight: 150, justifyContent: 'center' }}>
            <View style={{ opacity: 0.2 }}>
              <AppText>{partnerAnswer}</AppText>
            </View>
            <View
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                margin: theme.spacing.lg,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText variant="title" align="center">
                {`🔒 ${partner} already answered! Submit yours to unlock.`}
              </AppText>
            </View>
          </SoftCard>
        )}
      </View>
    </Screen>
  );
}
