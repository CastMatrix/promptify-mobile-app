import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import {
  AppButton,
  AppInput,
  AppText,
} from '../../../design-system/components';
import { useToast } from '../../../design-system/components/AppToast';
import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { CouplePortrait } from '../components/CouplePortrait';
import { DoodleCanvas } from '../components/DoodleCanvas';
import { DrawTools } from '../components/DrawTools';
import { VoiceStickerPill } from '../components/VoiceStickerPill';
import { VoiceStickerRecorder } from '../components/VoiceStickerRecorder';
import { SkyBackdrop } from '../components/weather/SkyBackdrop';
import { WeatherEffects } from '../components/weather/WeatherEffects';
import { WeatherInfoCard } from '../components/weather/WeatherInfoCard';
import { WidgetBloomPopup } from '../components/WidgetBloomPopup';
import { WidgetPreviewCard } from '../components/WidgetPreviewCard';
import {
  ModeSwitcher,
  MoodSelector,
  moodDisplayLabel,
} from '../components/MoodSelector';
import { ReactionBar } from '../components/ReactionBar';
import { SnapViewfinder } from '../components/SnapViewfinder';
import { DOODLE_COLORS } from '../model/doodle';
import { coupleName } from '../model/googleWeather';
import {
  conditionFromGoogle,
  PREVIEW_CONDITIONS,
  skyConditionById,
} from '../model/skyCondition';
import type { MemoryItem } from '../model/types';
import { MOOD_CHIPS, useCoupleStore } from '../store/useCoupleStore';
import type { MainTabParamList } from '../../../app/navigation/navigationTypes';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import {
  useDistanceView,
  usePartnerWeather,
} from '../../location/hooks/useLocationSharing';
import { isStaleLocation } from '../../location/model/geo';
import {
  formatDistanceKm as formatKmLocalized,
  formatNumber,
  formatRelativeTime,
} from '../../../localization/formatting';

export function TodayScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const responsive = useResponsive();
  const you = useCoupleStore(state => state.you);
  const partner = useCoupleStore(state => state.partner);
  const portraits = useCoupleStore(state => state.portraits);
  const online = useCoupleStore(state => state.partnerOnline);
  const together = useCoupleStore(state => state.together);
  const setTogether = useCoupleStore(state => state.setTogether);
  const distanceKm = useCoupleStore(state => state.distanceKm);
  const sky = useCoupleStore(
    state => state.skies[coupleName(state.partner)] ?? 'LIGHT_RAIN',
  );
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
  const [color, setColor] = useState<string>(DOODLE_COLORS[0] ?? '#FF6B6B');
  const [brush, setBrush] = useState(6);
  const [widgetOpen, setWidgetOpen] = useState(false);
  const navigation =
    useNavigation<BottomTabNavigationProp<MainTabParamList, 'Today'>>();
  const { home } = usePartnerHome();
  // Real account names from the backend home; the demo names stay as the
  // fallback for the offline/local session.
  const displayYou = home.data?.youName ?? you;
  const displayPartner = home.data?.partnerName ?? partner;
  const { data: distanceView } = useDistanceView();
  const { data: weather } = usePartnerWeather();
  // Tapping the weather card previews every sky condition in turn, then
  // returns to the live (or demo) sky. Previewing never changes real data.
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const previewCondition =
    previewIndex != null ? PREVIEW_CONDITIONS[previewIndex] ?? null : null;
  const cyclePreview = () => {
    setPreviewIndex(current => {
      if (current == null) {
        return 0;
      }
      return current + 1 >= PREVIEW_CONDITIONS.length ? null : current + 1;
    });
  };
  const mockCondition = conditionFromGoogle(sky);
  const liveWeather = weather?.available ? weather : null;
  const activeCondition =
    previewCondition ??
    (liveWeather?.condition ? liveWeather.condition : mockCondition);
  const activeInfo = skyConditionById(activeCondition);
  const moonPhase = previewCondition
    ? activeInfo.demo.moonPhase
    : liveWeather
    ? liveWeather.moonPhase
    : activeInfo.demo.moonPhase;
  const partnerOnline = distanceView?.isPartnerOnline ?? online;
  const distanceLabel = together
    ? t('today.togetherNow')
    : distanceView?.distanceKm != null
    ? `${formatKmLocalized(distanceView.distanceKm)} ${t(
        'settings.distanceUnit',
      )}`
    : distanceView?.partnerSharing
    ? t('today.locating')
    : distanceView
    ? t('today.partnerLocationOff')
    : t('today.kmApart', { value: formatNumber(distanceKm) });

  const canvasHeight = responsive.isLandscape
    ? Math.min(260, Math.round(responsive.height * 0.4))
    : Math.min(380, Math.round(responsive.size(280)));

  const send = () => {
    if (mode === 'draw' && strokes.length === 0) {
      toast.show(t('today.drawBeforeSending'));
      return;
    }
    if (mode === 'snap' && !snap) {
      toast.show(t('today.snapBeforeSending'));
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
          : t('today.doodleFor', { partner: displayPartner }),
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
    toast.show(t('today.sentToHome', { partner: displayPartner }));
  };

  const draftVoice = voiceNotes.find(note => note.id === draftVoiceNoteId);
  const scene = activeInfo.scene;
  const onDarkSky = scene.ink === 'light';
  const glass = {
    backgroundColor: onDarkSky
      ? 'rgba(12,16,28,0.38)'
      : 'rgba(255,255,255,0.55)',
    borderColor: onDarkSky ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)',
  };
  const glassInk = onDarkSky ? '#FAF7F2' : '#2C2420';
  const glassMuted = onDarkSky ? 'rgba(250,247,242,0.76)' : '#5C534C';
  const updatedAgo = distanceView?.lastUpdatedAt
    ? formatRelativeTime(distanceView.lastUpdatedAt)
    : '';
  const distanceCaption =
    distanceView?.partnerSharing && distanceView.lastUpdatedAt
      ? `${
          isStaleLocation(distanceView.lastUpdatedAt, Date.now())
            ? t('today.lastKnownFrom', { partner: displayPartner })
            : distanceView.partnerCity
            ? t('today.partnerInCity', {
                partner: displayPartner,
                city: distanceView.partnerCity,
              })
            : t('today.partnerLastLocation', { partner: displayPartner })
        }${
          updatedAgo
            ? ` · ${t('today.updatedSuffix', { time: updatedAgo })}`
            : ''
        }`
      : null;

  return (
    <View style={{ flex: 1, backgroundColor: scene.base }}>
      <SkyBackdrop condition={activeCondition} moonPhase={moonPhase} />
      <WeatherEffects condition={activeCondition} />
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={{ flex: 1, backgroundColor: 'transparent' }}
      >
        <View
          style={{
            gap: theme.spacing.sm,
            paddingHorizontal: responsive.horizontalPadding,
            paddingTop: theme.spacing.md,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: theme.spacing.sm,
            }}
          >
            <CouplePortrait
              you={displayYou}
              partner={displayPartner}
              yourPortrait={portraits[coupleName(you)]}
              partnerPortrait={portraits[coupleName(partner)]}
              yourImageUrl={home.data?.youAvatarUrl}
              partnerImageUrl={home.data?.partnerAvatarUrl}
              onEditOwn={() => navigation.navigate('Settings')}
              showEditBadge={false}
              size={40}
              ringColor="#FFF8F2"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: together }}
              onPress={() => setTogether(!together)}
              style={{
                minHeight: Dimensions.touchTarget,
                justifyContent: 'center',
                paddingHorizontal: theme.spacing.lg,
                borderRadius: theme.radius.pill,
                borderWidth: 1,
                borderColor: together
                  ? theme.colors.secondary
                  : glass.borderColor,
                backgroundColor: together
                  ? theme.colors.secondary
                  : glass.backgroundColor,
              }}
            >
              <AppText color={together ? theme.colors.onSecondary : glassInk}>
                {distanceLabel}
              </AppText>
            </Pressable>
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.sm,
            }}
          >
            <View
              accessibilityLabel={
                partnerOnline
                  ? t('today.partnerOnlineLabel')
                  : t('today.partnerOfflineLabel')
              }
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: partnerOnline
                  ? theme.colors.success
                  : theme.colors.border,
              }}
            />
            <AppText variant="headline" color={scene.title} style={{ flex: 1 }}>
              {`${displayYou} & ${displayPartner}`}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                widgetOpen
                  ? t('today.closeWidgetLabel')
                  : t('today.openWidgetLabel')
              }
              accessibilityState={{ expanded: widgetOpen }}
              onPress={() => setWidgetOpen(open => !open)}
              style={{
                minHeight: Dimensions.touchTarget,
                justifyContent: 'center',
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.pill,
                backgroundColor: widgetOpen
                  ? theme.colors.primary
                  : theme.colors.surface,
                zIndex: 2,
              }}
            >
              <AppText
                variant="label"
                color={widgetOpen ? theme.colors.onPrimary : theme.colors.text}
              >
                {widgetOpen ? t('common.close') : t('today.widgetButton')}
              </AppText>
            </Pressable>
          </View>
          {distanceCaption ? (
            <AppText variant="caption" color={glassMuted}>
              {distanceCaption}
            </AppText>
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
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
            <WeatherInfoCard
              condition={sky}
              partner={displayPartner}
              onCycle={cyclePreview}
              city={distanceView?.partnerCity ?? null}
              weather={weather ?? null}
              previewCondition={previewCondition}
            />
            <View
              style={{
                borderRadius: theme.radius.xl,
                borderWidth: 1,
                padding: theme.spacing.lg,
                gap: theme.spacing.xs,
                backgroundColor: glass.backgroundColor,
                borderColor: glass.borderColor,
              }}
            >
              <AppText variant="caption" color={glassMuted}>
                {t('today.fromPartner', { partner: displayPartner })}
              </AppText>
              <AppText color={glassInk}>{partnerMood}</AppText>
            </View>
            <ModeSwitcher mode={mode} onChange={setMode} />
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
              ) : null}
              {draftVoice && mode !== 'mood' ? (
                <VoiceStickerPill note={draftVoice} />
              ) : null}
              {mode !== 'mood' ? (
                <ReactionBar
                  onReact={emoji => {
                    addReaction(emoji);
                    toast.show(t('today.reactionSent', { emoji }));
                  }}
                />
              ) : null}
            </View>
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
            {mode === 'mood' ? (
              <MoodSelector
                options={MOOD_CHIPS}
                value={draftMood}
                onChange={setDraftMood}
              />
            ) : (
              <VoiceStickerRecorder
                onAttach={note => {
                  addVoiceNote(note);
                  attachVoiceNote(note.id, 'draft');
                }}
              />
            )}
            <AppInput
              label={t('today.microNoteLabel')}
              value={draftNote}
              onChangeText={setDraftNote}
              maxLength={40}
              placeholder={t('today.microNotePlaceholder')}
            />
          </ScrollView>
          <View
            style={{
              paddingHorizontal: responsive.horizontalPadding,
              paddingTop: theme.spacing.sm,
              paddingBottom: theme.spacing.sm,
              borderTopWidth: 1,
              backgroundColor: glass.backgroundColor,
              borderTopColor: glass.borderColor,
            }}
          >
            <AppButton
              label={t('today.sendToHomeScreen', { partner: displayPartner })}
              onPress={send}
            />
          </View>
          <WidgetBloomPopup
            visible={widgetOpen}
            onClose={() => setWidgetOpen(false)}
          >
            <WidgetPreviewCard
              strokes={strokes}
              snap={mode === 'snap' ? snap : null}
              popover
              height={responsive.isLandscape ? 84 : 96}
              caption={t('today.widgetCaption')}
            />
          </WidgetBloomPopup>
        </View>
      </SafeAreaView>
    </View>
  );
}
