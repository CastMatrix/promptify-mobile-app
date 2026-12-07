import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';

import {
  AppButton,
  AppInput,
  AppText,
  Screen,
} from '../../../design-system/components';
import { useToast } from '../../../design-system/components/AppToast';
import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import {
  usePreferencesStore,
  type ThemePreference,
} from '../../settings/store/preferencesStore';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { CompanionPetCard } from '../components/CompanionPetCard';
import { FlightTrackerCard } from '../components/FlightTrackerCard';
import { DoodleCanvas } from '../components/DoodleCanvas';
import { DrawTools } from '../components/DrawTools';
import { HapticPulseCard } from '../components/HapticPulseCard';
import { NowPlayingWidgetCard } from '../components/NowPlayingWidgetCard';
import { VoiceStickerPill } from '../components/VoiceStickerPill';
import { VoiceStickerRecorder } from '../components/VoiceStickerRecorder';
import { ThrowbackCard } from '../components/ThrowbackCard';
import { TimezoneOverlapCard } from '../components/TimezoneOverlapCard';
import { WidgetPreviewCard } from '../components/WidgetPreviewCard';
import { ModeSwitcher, MoodSelector } from '../components/MoodSelector';
import { ReactionBar } from '../components/ReactionBar';
import { SnapViewfinder } from '../components/SnapViewfinder';
import { SoftCard } from '../components/SoftCard';
import { DOODLE_COLORS } from '../model/doodle';
import type { MemoryItem } from '../model/types';
import { MOOD_CHIPS, useCoupleStore } from '../store/useCoupleStore';

const THEME_CYCLE: ThemePreference[] = ['system', 'light', 'dark'];

export function TodayScreen() {
  const theme = useTheme();
  const toast = useToast();
  const responsive = useResponsive();
  const preference = usePreferencesStore(state => state.theme);
  const setPreference = usePreferencesStore(state => state.setTheme);
  const you = useCoupleStore(state => state.you);
  const partner = useCoupleStore(state => state.partner);
  const online = useCoupleStore(state => state.partnerOnline);
  const together = useCoupleStore(state => state.together);
  const setTogether = useCoupleStore(state => state.setTogether);
  const distanceKm = useCoupleStore(state => state.distanceKm);
  const weatherLabel = useCoupleStore(state => state.weatherLabel);
  const partnerMood = useCoupleStore(state => state.partnerMood);
  const draftMood = useCoupleStore(state => state.draftMood);
  const setDraftMood = useCoupleStore(state => state.setDraftMood);
  const draftNote = useCoupleStore(state => state.draftNote);
  const setDraftNote = useCoupleStore(state => state.setDraftNote);
  const mode = useCoupleStore(state => state.mode);
  const setMode = useCoupleStore(state => state.setMode);
  const strokes = useCoupleStore(state => state.strokes);
  const addStroke = useCoupleStore(state => state.addStroke);
  const undoStroke = useCoupleStore(state => state.undoStroke);
  const clearStrokes = useCoupleStore(state => state.clearStrokes);
  const snap = useCoupleStore(state => state.snap);
  const setSnap = useCoupleStore(state => state.setSnap);
  const addReaction = useCoupleStore(state => state.addReaction);
  const publishMood = useCoupleStore(state => state.publishMood);
  const addMemory = useCoupleStore(state => state.addMemory);
  const addVoiceNote = useCoupleStore(state => state.addVoiceNote);
  const attachVoiceNote = useCoupleStore(state => state.attachVoiceNote);
  const draftVoiceNoteId = useCoupleStore(state => state.draftVoiceNoteId);
  const voiceNotes = useCoupleStore(state => state.voiceNotes);
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const [color, setColor] = useState<string>(DOODLE_COLORS[0] ?? '#FF6B6B');
  const [brush, setBrush] = useState(6);

  const canvasHeight = responsive.isLandscape
    ? Math.min(260, Math.round(responsive.height * 0.4))
    : Math.min(380, Math.round(responsive.size(280)));

  const cycleTheme = () => {
    const index = THEME_CYCLE.indexOf(preference);
    const next = THEME_CYCLE[(index + 1) % THEME_CYCLE.length] ?? 'system';
    setPreference(next);
  };

  const send = () => {
    if (mode === 'draw' && strokes.length === 0) {
      toast.show('Draw a doodle before sending.');
      return;
    }
    if (mode === 'snap' && !snap) {
      toast.show('Capture a snap before sending.');
      return;
    }
    const note = draftNote.trim();
    const moodLabel = `${draftMood.emoji} ${draftMood.label}${
      note ? ` • ${note}` : ''
    }`;
    const item: MemoryItem = {
      id: `mem-${Date.now()}`,
      voiceNoteId: mode === 'mood' ? undefined : draftVoiceNoteId ?? undefined,
      kind: mode === 'draw' ? 'doodle' : mode === 'snap' ? 'snap' : 'mood',
      title:
        mode === 'snap' && snap
          ? snap.label
          : mode === 'mood'
          ? moodLabel
          : `Doodle for ${partner}`,
      createdAt: new Date().toISOString(),
      note: note || undefined,
      strokes: mode === 'draw' ? strokes : undefined,
      snap: mode === 'snap' && snap ? snap : undefined,
    };
    if (mode === 'mood') {
      publishMood(moodLabel);
    }
    if (item.voiceNoteId) {
      attachVoiceNote(item.voiceNoteId, item.id);
    }
    addMemory(item);
    toast.show(`Sent to ${partner}'s home screen`);
  };

  const openFeature = (
    screen:
      | 'CoDraw'
      | 'AmbientSync'
      | 'DateJar'
      | 'TimeCapsule'
      | 'WatchParty'
      | 'Wishlist'
      | 'WidgetStack'
      | 'ThemeStudio'
      | 'ViralLab',
  ) => {
    const parent =
      navigation.getParent<NativeStackNavigationProp<CoupleStackParamList>>();
    (parent ?? navigation).navigate(screen);
  };
  const draftVoice = voiceNotes.find(note => note.id === draftVoiceNoteId);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.spacing.sm,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
          }}
        >
          <View
            accessibilityLabel={
              online ? 'Partner is online' : 'Partner is offline'
            }
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: online
                ? theme.colors.success
                : theme.colors.border,
            }}
          />
          <AppText variant="headline">Aarav & Diya</AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Appearance ${preference}`}
          onPress={cycleTheme}
          style={{
            minHeight: Dimensions.touchTarget,
            justifyContent: 'center',
            paddingHorizontal: theme.spacing.md,
            borderRadius: theme.radius.pill,
            backgroundColor: theme.colors.surface,
          }}
        >
          <AppText variant="label">{preference}</AppText>
        </Pressable>
      </View>
      <AppText color={theme.colors.textSecondary}>{`You are ${you}`}</AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        <AppButton
          label="Co-Draw Live"
          fullWidth={false}
          onPress={() => openFeature('CoDraw')}
        />
        <AppButton
          label="Ambient"
          variant="secondary"
          fullWidth={false}
          onPress={() => openFeature('AmbientSync')}
        />
        <AppButton
          label="Watch party"
          variant="outline"
          fullWidth={false}
          onPress={() => openFeature('WatchParty')}
        />
        <AppButton
          label="Widget guide"
          variant="secondary"
          fullWidth={false}
          onPress={() => openFeature('WidgetStack')}
        />
        <AppButton
          label="Themes"
          variant="outline"
          fullWidth={false}
          onPress={() => openFeature('ThemeStudio')}
        />
        <AppButton
          label="Viral & Fun"
          fullWidth={false}
          onPress={() => openFeature('ViralLab')}
        />
      </View>
      <WidgetPreviewCard
        strokes={strokes}
        snap={mode === 'snap' ? snap : null}
        height={responsive.isLandscape ? 140 : 168}
        caption="Home screen widget"
      />
      <ThrowbackCard />
      <FlightTrackerCard />
      <TimezoneOverlapCard />
      <CompanionPetCard />
      <NowPlayingWidgetCard />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: together }}
          onPress={() => setTogether(!together)}
          style={{
            minHeight: Dimensions.touchTarget,
            justifyContent: 'center',
            paddingHorizontal: theme.spacing.lg,
            borderRadius: theme.radius.pill,
            backgroundColor: together
              ? theme.colors.secondary
              : theme.colors.surface,
          }}
        >
          <AppText
            color={together ? theme.colors.onSecondary : theme.colors.text}
          >
            {together ? 'Together now' : `${distanceKm} km apart`}
          </AppText>
        </Pressable>
        <View
          style={{
            minHeight: Dimensions.touchTarget,
            justifyContent: 'center',
            paddingHorizontal: theme.spacing.lg,
            borderRadius: theme.radius.pill,
            backgroundColor: theme.colors.surface,
          }}
        >
          <AppText>{weatherLabel}</AppText>
        </View>
      </View>
      <SoftCard>
        <AppText>{partnerMood}</AppText>
      </SoftCard>
      <View>
        {mode === 'draw' ? (
          <DoodleCanvas
            strokes={strokes}
            color={color}
            brush={brush}
            height={canvasHeight}
            onStrokeEnd={addStroke}
          />
        ) : null}
        {mode === 'snap' ? (
          <SnapViewfinder
            height={canvasHeight}
            selected={snap}
            onCapture={setSnap}
          />
        ) : null}
        {mode === 'mood' ? (
          <SoftCard
            style={{ minHeight: canvasHeight, justifyContent: 'center' }}
          >
            <AppText variant="display" align="center">
              {draftMood.emoji}
            </AppText>
            <AppText variant="title" align="center">
              {draftMood.label}
            </AppText>
            {draftNote ? (
              <AppText align="center" color={theme.colors.textSecondary}>
                {draftNote}
              </AppText>
            ) : null}
          </SoftCard>
        ) : null}
        {draftVoice && mode !== 'mood' ? (
          <VoiceStickerPill note={draftVoice} />
        ) : null}
        {mode !== 'mood' ? (
          <ReactionBar
            onReact={emoji => {
              addReaction(emoji);
              toast.show(`Sent ${emoji}`);
            }}
          />
        ) : null}
      </View>
      <ModeSwitcher mode={mode} onChange={setMode} />
      {mode === 'draw' ? (
        <DrawTools
          color={color}
          brush={brush}
          onColor={setColor}
          onBrush={setBrush}
          onUndo={undoStroke}
          onClear={clearStrokes}
        />
      ) : null}
      {mode !== 'mood' ? (
        <VoiceStickerRecorder
          onAttach={note => {
            addVoiceNote(note);
            attachVoiceNote(note.id, 'draft');
          }}
        />
      ) : null}
      <HapticPulseCard />
      <MoodSelector
        options={MOOD_CHIPS}
        value={draftMood}
        onChange={setDraftMood}
      />
      <AppInput
        label="Micro note"
        value={draftNote}
        onChangeText={setDraftNote}
        maxLength={40}
        placeholder="A tiny note, 40 characters"
      />
      <AppButton label={`Send to ${partner}'s Home Screen`} onPress={send} />
    </Screen>
  );
}
