import { Pressable, View } from 'react-native';

import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import { useCoupleStore } from '../store/useCoupleStore';

export function TriviaQuizScreen() {
  const theme = useTheme();
  const partner = useCoupleStore(state => state.partner);
  const session = useCoupleStore(state => state.triviaSession);
  const answerTrivia = useCoupleStore(state => state.answerTrivia);
  const resetTrivia = useCoupleStore(state => state.resetTrivia);
  const answered = session.questions.filter(
    question => question.selectedOptionIndex !== null,
  ).length;
  const current =
    session.questions.find(question => question.selectedOptionIndex === null) ??
    session.questions[session.questions.length - 1];
  const finished = answered === session.questions.length;

  const quizWash = theme.mode === 'dark' ? '#2A2440' : '#F6F1FF';

  return (
    <PlayFrame kicker="Dates" title="Trivia">
      <SoftCard style={{ backgroundColor: quizWash }}>
        <AppText variant="title">{`${session.compatibilityScore}% Sync`}</AppText>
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
              width: `${session.compatibilityScore}%`,
              height: '100%',
              backgroundColor: theme.colors.lavender,
            }}
          />
        </View>
        <AppText color={theme.colors.textSecondary}>
          {`Week ${session.weekNumber} · ${Math.min(
            answered + (finished ? 0 : 1),
            session.questions.length,
          )} / ${session.questions.length}`}
        </AppText>
      </SoftCard>
      {current ? (
        <SoftCard style={{ backgroundColor: quizWash }}>
          <AppText variant="title">{current.prompt}</AppText>
          {current.options.map((option, index) => {
            const selected = current.selectedOptionIndex === index;
            const revealed = current.selectedOptionIndex !== null;
            const correct = index === current.actualAnswerIndex;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                disabled={revealed}
                onPress={() => answerTrivia(current.id, index)}
                style={{
                  minHeight: 48,
                  justifyContent: 'center',
                  padding: theme.spacing.md,
                  borderRadius: theme.radius.lg,
                  backgroundColor:
                    revealed && correct
                      ? theme.colors.secondary
                      : selected
                      ? theme.colors.primary
                      : theme.colors.surfaceElevated,
                }}
              >
                <AppText
                  color={
                    selected && !correct
                      ? theme.colors.onPrimary
                      : theme.colors.text
                  }
                >
                  {option}
                </AppText>
              </Pressable>
            );
          })}
          {current.selectedOptionIndex !== null ? (
            <AppText>
              {current.selectedOptionIndex === current.actualAnswerIndex
                ? `Match. You know ${partner}.`
                : `${partner}'s answer was ${
                    current.options[current.actualAnswerIndex] ?? 'hidden'
                  }.`}
            </AppText>
          ) : null}
        </SoftCard>
      ) : null}
      {finished ? (
        <SoftCard style={{ backgroundColor: quizWash }}>
          <AppText variant="title">This week</AppText>
          <AppText>
            {`You matched ${session.compatibilityScore}% of ${partner}'s habits and memories.`}
          </AppText>
          <AppButton label="Play Again" onPress={resetTrivia} />
        </SoftCard>
      ) : null}
    </PlayFrame>
  );
}
