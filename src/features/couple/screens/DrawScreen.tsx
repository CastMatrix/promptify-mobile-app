import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { AppInput } from '../../../design-system/components';
import { useToast } from '../../../design-system/components/AppToast';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ComposeHeader } from '../components/ComposeHeader';
import { DoodleCanvas } from '../components/DoodleCanvas';
import { DrawTools } from '../components/DrawTools';
import { VoiceStickerPill } from '../components/VoiceStickerPill';
import { VoiceStickerRecorder } from '../components/VoiceStickerRecorder';
import { ReactionBar } from '../components/ReactionBar';
import { DOODLE_COLORS } from '../model/doodle';
import { useCoupleStore } from '../store/useCoupleStore';
import { useCreateDoodle } from '../hooks/useMemories';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';

export function DrawScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const responsive = useResponsive();
  const navigation = useNavigation();
  const partner = useCoupleStore(state => state.partner);
  const strokes = useCoupleStore(state => state.strokes);
  const addStroke = useCoupleStore(state => state.addStroke);
  const undoStroke = useCoupleStore(state => state.undoStroke);
  const clearStrokes = useCoupleStore(state => state.clearStrokes);
  const addReaction = useCoupleStore(state => state.addReaction);
  const addVoiceNote = useCoupleStore(state => state.addVoiceNote);
  const attachVoiceNote = useCoupleStore(state => state.attachVoiceNote);
  const draftVoiceNoteId = useCoupleStore(state => state.draftVoiceNoteId);
  const voiceNotes = useCoupleStore(state => state.voiceNotes);
  const draftNote = useCoupleStore(state => state.draftNote);
  const setDraftNote = useCoupleStore(state => state.setDraftNote);
  const [color, setColor] = useState<string>(DOODLE_COLORS[0] ?? '#FF6B6B');
  const [brush, setBrush] = useState(6);
  const createDoodle = useCreateDoodle();
  const { home } = usePartnerHome();
  const displayPartner = home.data?.partnerName ?? partner;

  // Size the canvas from the actual window height so the editor fits
  // portrait and landscape alike (responsive tracks rotation live).
  const canvasHeight = responsive.isLandscape
    ? Math.max(160, Math.min(280, Math.round(responsive.height * 0.45)))
    : Math.max(220, Math.min(420, Math.round(responsive.height * 0.42)));

  const draftVoice = voiceNotes.find(note => note.id === draftVoiceNoteId);

  const sendDraw = async () => {
    if (strokes.length === 0) {
      toast.show(t('today.drawBeforeSending'));
      return;
    }
    try {
      await createDoodle.mutateAsync({
        strokes,
        note: draftNote.trim() || undefined,
      });
    } catch {
      toast.show(t('errors.doodleSendFailed'));
      return;
    }
    toast.show(t('today.sentToHome', { partner: displayPartner }));
    navigation.goBack();
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        <ComposeHeader
          title={t('modes.draw')}
          onBack={() => navigation.goBack()}
          onSend={() => {
            void sendDraw();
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
          <View>
            <DoodleCanvas
              strokes={strokes}
              color={color}
              brush={brush}
              height={canvasHeight}
              onStrokeEnd={addStroke}
            />
            {draftVoice ? <VoiceStickerPill note={draftVoice} /> : null}
            <ReactionBar
              onReact={emoji => {
                addReaction(emoji);
                toast.show(t('today.reactionSent', { emoji }));
              }}
            />
          </View>
          <DrawTools
            color={color}
            brush={brush}
            onColor={setColor}
            onBrush={setBrush}
            onUndo={undoStroke}
            onClear={clearStrokes}
          />
          <VoiceStickerRecorder
            onAttach={note => {
              addVoiceNote(note);
              attachVoiceNote(note.id, 'draft');
            }}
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
