import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';

import { AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { QaBackdrop } from '../components/QaBackdrop';
import { GameButton, TriviaHeader, TriviaTip } from '../components/TriviaStage';
import { TriviaMark } from '../components/TriviaMark';
import { HAND_BOLD, JOURNAL_SERIF } from '../components/moments/momentUi';
import { useTriviaBack } from '../hooks/useTriviaBack';
import { useTriviaSync, useTriviaView } from '../hooks/useTrivia';

export function TriviaQuestionsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const leaveTrivia = useTriviaBack('home');
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const view = useTriviaView().data ?? null;
  useTriviaSync();
  const questions = view?.customQuestions ?? [];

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
        title={t('trivia.customYours')}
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
        {t('trivia.customListHeadline')}
      </AppText>
      <AppText
        style={{
          fontFamily: JOURNAL_SERIF,
          fontSize: 17,
          lineHeight: 24,
          color: theme.colors.textSecondary,
        }}
      >
        {questions.length > 0
          ? t('trivia.customListHint')
          : t('trivia.customListEmpty')}
      </AppText>

      {questions.map(question => (
        <View
          key={question.id}
          style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}
        >
          <TriviaMark name="letter" size={44} dark={theme.mode === 'dark'} />
          <View style={{ flex: 1, gap: 4 }}>
            <AppText style={{ fontWeight: '700' }}>{question.prompt}</AppText>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {question.options.join(' · ')}
            </AppText>
          </View>
        </View>
      ))}

      <GameButton
        label={t('trivia.customWrite')}
        disabled={!view?.hasPartner}
        onPress={() => navigation.navigate('TriviaCreate')}
      />
    </Screen>
  );
}
