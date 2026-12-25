import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { AppInput, AppText } from '../../../design-system/components';
import { useToast } from '../../../design-system/components/AppToast';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ComposeHeader } from '../components/ComposeHeader';
import { MoodSelector, moodDisplayLabel } from '../components/MoodSelector';
import { MOOD_CHIPS, useCoupleStore } from '../store/useCoupleStore';
import { updateMood } from '../../vinyl/api/vinylApi';
import { usePartnerHome, vinylKeys } from '../../vinyl/hooks/useVinylRecords';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';

export function SetMoodScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const responsive = useResponsive();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const queryClient = useQueryClient();
  const partner = useCoupleStore(state => state.partner);
  const draftMood = useCoupleStore(state => state.draftMood);
  const setDraftMood = useCoupleStore(state => state.setDraftMood);
  const draftNote = useCoupleStore(state => state.draftNote);
  const setDraftNote = useCoupleStore(state => state.setDraftNote);
  const { home } = usePartnerHome();
  const displayPartner = home.data?.partnerName ?? partner;

  const pageDark = theme.mode === 'dark';
  const glass = {
    backgroundColor: pageDark
      ? 'rgba(12,16,28,0.38)'
      : 'rgba(255,255,255,0.55)',
    borderColor: pageDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)',
  };
  const glassInk = pageDark ? '#FAF7F2' : '#2C2420';
  const glassMuted = pageDark ? 'rgba(250,247,242,0.76)' : '#5C534C';

  // Size the preview from the actual window height so it fits
  // portrait and landscape alike (responsive tracks rotation live).
  const canvasHeight = responsive.isLandscape
    ? Math.max(160, Math.min(280, Math.round(responsive.height * 0.45)))
    : Math.max(220, Math.min(420, Math.round(responsive.height * 0.42)));

  const leaveMood = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate('MainTabs');
  };

  const sendMood = async () => {
    try {
      const updated = await updateMood({
        emoji: draftMood.emoji,
        label: draftMood.label,
        note: draftNote.trim() || undefined,
      });
      queryClient.setQueryData(vinylKeys.home, updated);
    } catch {
      toast.show(t('errors.moodUpdateFailed'));
      return;
    }
    toast.show(t('today.sentToHome', { partner: displayPartner }));
    leaveMood();
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        <ComposeHeader
          title={t('modes.setMood')}
          onBack={leaveMood}
          onSend={() => {
            void sendMood();
          }}
          sendLabel={t('today.sendToHomeScreen', { partner: displayPartner })}
        />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            width: '100%',
            maxWidth: responsive.contentMaxWidth,
            alignSelf: 'center',
            paddingHorizontal: responsive.horizontalPadding,
            paddingVertical: theme.spacing.lg,
            gap: theme.spacing.lg,
          }}
        >
          <View
            style={{
              minHeight: canvasHeight,
              justifyContent: 'center',
              borderRadius: theme.radius.xl,
              borderWidth: 1,
              padding: theme.spacing.lg,
              gap: theme.spacing.sm,
              backgroundColor: glass.backgroundColor,
              borderColor: glass.borderColor,
            }}
          >
            <AppText variant="display" align="center">
              {draftMood.emoji}
            </AppText>
            <AppText variant="title" align="center" color={glassInk}>
              {moodDisplayLabel(t, draftMood.label)}
            </AppText>
            {draftNote ? (
              <AppText align="center" color={glassMuted}>
                {draftNote}
              </AppText>
            ) : null}
          </View>
          <MoodSelector
            options={MOOD_CHIPS}
            value={draftMood}
            onChange={setDraftMood}
          />
          <AppInput
            label={t('today.microNoteLabel')}
            value={draftNote}
            onChangeText={setDraftNote}
            maxLength={40}
            placeholder={t('today.microNotePlaceholder')}
          />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
