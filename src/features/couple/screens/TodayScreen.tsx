import { useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
  useNavigation,
  type CompositeNavigationProp,
} from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppInput, AppText } from '../../../design-system/components';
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
import { MoodSelector, moodDisplayLabel } from '../components/MoodSelector';
import { PlayTileIcon } from '../components/PlayTileIcon';
import { ReactionBar } from '../components/ReactionBar';
import { SnapViewfinder } from '../components/SnapViewfinder';
import { DOODLE_COLORS } from '../model/doodle';
import { coupleName } from '../model/googleWeather';
import {
  conditionFromGoogle,
  PREVIEW_CONDITIONS,
  skyConditionById,
} from '../model/skyCondition';
import { MOOD_CHIPS, useCoupleStore } from '../store/useCoupleStore';
import type { MainTabParamList } from '../../../app/navigation/navigationTypes';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { usePartnerHome, vinylKeys } from '../../vinyl/hooks/useVinylRecords';
import { updateMood } from '../../vinyl/api/vinylApi';
import {
  useCreateDoodle,
  useCreateSnap,
  useLatestReceivedMemory,
} from '../hooks/useMemories';
import { uploadSnapPhoto } from '../api/coupleApi';
import { captureSnapPhoto, type SnapPhoto } from '../media/pickSnap';
import { pickPhoto } from '../../vinyl/media/pickPhoto';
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
  const queryClient = useQueryClient();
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
  const addReaction = useCoupleStore(state => state.addReaction);
  const addVoiceNote = useCoupleStore(state => state.addVoiceNote);
  const attachVoiceNote = useCoupleStore(state => state.attachVoiceNote);
  const draftVoiceNoteId = useCoupleStore(state => state.draftVoiceNoteId);
  const voiceNotes = useCoupleStore(state => state.voiceNotes);
  const [color, setColor] = useState<string>(DOODLE_COLORS[0] ?? '#FF6B6B');
  const [brush, setBrush] = useState(6);
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [snapPhoto, setSnapPhoto] = useState<SnapPhoto | null>(null);
  const snapSendInFlight = useRef(false);
  const navigation =
    useNavigation<
      CompositeNavigationProp<
        BottomTabNavigationProp<MainTabParamList, 'Today'>,
        NativeStackNavigationProp<CoupleStackParamList>
      >
    >();
  const { home } = usePartnerHome();
  const createDoodle = useCreateDoodle();
  const createSnap = useCreateSnap();
  const latestDoodle = useLatestReceivedMemory('doodle', home.data?.youId);
  const latestSnap = useLatestReceivedMemory('snap', home.data?.youId);
  const snapPhotoUrl = latestSnap?.snap?.photoUrl ?? null;
  const showReceivedSnap =
    snapPhotoUrl != null &&
    (latestDoodle == null ||
      (latestSnap != null && latestSnap.createdAt > latestDoodle.createdAt));
  const receivedDoodleStrokes =
    !showReceivedSnap && latestDoodle && latestDoodle.strokes.length > 0
      ? latestDoodle.strokes
      : null;
  const pickFromCamera = async () => {
    try {
      const photo = await captureSnapPhoto();
      if (photo) {
        setSnapPhoto(photo);
      }
    } catch {
      toast.show(t('errors.snapPhotoFailed'));
    }
  };
  const pickFromGallery = async () => {
    try {
      const photo = await pickPhoto();
      if (photo) {
        setSnapPhoto(photo);
      }
    } catch {
      toast.show(t('errors.snapPhotoFailed'));
    }
  };
  // Real account names from the backend home; the demo names stay as the
  // fallback for the offline/local session.
  const displayYou = home.data?.youName ?? you;
  const displayPartner = home.data?.partnerName ?? partner;
  const { data: distanceView } = useDistanceView();
  const { data: weather } = usePartnerWeather();
  // Tapping the weather card previews every sky condition in turn, then
  // returns to the live (or demo) sky. Previewing never changes real data.
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [composing, setComposing] = useState(false);
  const [drawMenuOpen, setDrawMenuOpen] = useState(false);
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

  const partnerMoodState = home.data?.moods.partner ?? null;
  const partnerMoodText = partnerMoodState
    ? `${partnerMoodState.emoji} ${moodDisplayLabel(
        t,
        partnerMoodState.label,
      )}${partnerMoodState.note ? ` • ${partnerMoodState.note}` : ''}`
    : partnerMood;
  // Header shows the mood label first, with the emoji trailing on the right.
  const headerMoodText = partnerMoodState
    ? `${moodDisplayLabel(t, partnerMoodState.label)}${
        partnerMoodState.note ? ` • ${partnerMoodState.note}` : ''
      } ${partnerMoodState.emoji}`
    : partnerMood.replace(/^(\S+)\s+(.*)$/, '$2 $1');

  const canvasHeight = responsive.isLandscape
    ? Math.min(260, Math.round(responsive.height * 0.4))
    : Math.min(380, Math.round(responsive.size(280)));

  const cardHeight = responsive.isLandscape ? 120 : 168;

  const send = async () => {
    if (mode === 'draw' && strokes.length === 0) {
      toast.show(t('today.drawBeforeSending'));
      return false;
    }
    if (mode === 'snap' && !snapPhoto) {
      toast.show(t('today.snapBeforeSending'));
      return false;
    }
    const note = draftNote.trim();
    if (mode === 'mood') {
      try {
        const updated = await updateMood({
          emoji: draftMood.emoji,
          label: draftMood.label,
          note: note || undefined,
        });
        queryClient.setQueryData(vinylKeys.home, updated);
      } catch {
        toast.show(t('errors.moodUpdateFailed'));
        return false;
      }
    }
    if (mode === 'draw') {
      try {
        await createDoodle.mutateAsync({
          strokes,
          note: note || undefined,
        });
      } catch {
        toast.show(t('errors.doodleSendFailed'));
        return false;
      }
    }
    if (mode === 'snap' && snapPhoto) {
      if (snapSendInFlight.current) {
        return false;
      }
      snapSendInFlight.current = true;
      try {
        const mediaKey = await uploadSnapPhoto({
          fileUri: snapPhoto.uri,
          contentType: snapPhoto.contentType,
        });
        await createSnap.mutateAsync({
          mediaKey,
          note: note || undefined,
        });
        setSnapPhoto(null);
      } catch {
        toast.show(t('errors.snapSendFailed'));
        return false;
      } finally {
        snapSendInFlight.current = false;
      }
    }
    toast.show(t('today.sentToHome', { partner: displayPartner }));
    return true;
  };

  const draftVoice = voiceNotes.find(note => note.id === draftVoiceNoteId);
  const openCompose = (nextMode: 'draw' | 'snap' | 'mood') => {
    setMode(nextMode);
    setDrawMenuOpen(false);
    setComposing(true);
  };
  const handleSend = async () => {
    const sent = await send();
    if (sent) {
      setComposing(false);
    }
  };
  const composeTitle =
    mode === 'draw'
      ? t('modes.draw')
      : mode === 'snap'
      ? t('modes.snap')
      : t('modes.setMood');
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
  const todayCardStyle = {
    flex: 1,
    height: cardHeight,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.sm,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: glass.borderColor,
    backgroundColor: glass.backgroundColor,
  };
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
        {!composing ? (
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
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.xs,
                  flexShrink: 1,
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
                <View
                  accessibilityLabel={`${t('today.fromPartner', {
                    partner: displayPartner,
                  })}: ${partnerMoodText}`}
                  style={{ flexShrink: 1 }}
                >
                  <AppText
                    variant="caption"
                    color={glassMuted}
                    numberOfLines={1}
                    style={{ fontSize: 10, lineHeight: 12 }}
                  >
                    {t('today.fromPartner', { partner: displayPartner })}
                  </AppText>
                  <AppText numberOfLines={1} color={glassInk}>
                    {headerMoodText}
                  </AppText>
                </View>
              </View>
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
              <AppText
                variant="headline"
                color={scene.title}
                style={{ flex: 1 }}
              >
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
                  color={
                    widgetOpen ? theme.colors.onPrimary : theme.colors.text
                  }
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
        ) : null}
        <View style={{ flex: 1 }}>
          {composing ? (
            <>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.sm,
                  paddingHorizontal: responsive.horizontalPadding,
                  paddingTop: theme.spacing.md,
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.back')}
                  onPress={() => setComposing(false)}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: glass.backgroundColor,
                    borderWidth: 1,
                    borderColor: glass.borderColor,
                  }}
                >
                  <AppText variant="title" color={glassInk}>
                    {'←'}
                  </AppText>
                </Pressable>
                <AppText
                  variant="title"
                  color={scene.title}
                  style={{ flex: 1 }}
                  numberOfLines={1}
                >
                  {composeTitle}
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('today.sendToHomeScreen', {
                    partner: displayPartner,
                  })}
                  onPress={() => {
                    void handleSend();
                  }}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: theme.colors.primary,
                  }}
                >
                  <PlayTileIcon
                    name="send"
                    size={20}
                    color={theme.colors.onPrimary}
                  />
                </Pressable>
              </View>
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
                      photoUri={snapPhoto?.uri ?? null}
                      onCamera={() => {
                        void pickFromCamera();
                      }}
                      onGallery={() => {
                        void pickFromGallery();
                      }}
                      onClear={() => setSnapPhoto(null)}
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
            </>
          ) : (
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
              <View style={{ position: 'relative' }}>
                {drawMenuOpen ? (
                  <View
                    style={{
                      position: 'absolute',
                      bottom: '100%',
                      left: 0,
                      marginBottom: theme.spacing.xs,
                      zIndex: 5,
                      elevation: 5,
                      flexDirection: 'row',
                      gap: theme.spacing.md,
                      backgroundColor: theme.colors.surface,
                      borderWidth: 1,
                      borderColor: theme.colors.border,
                      borderRadius: theme.radius.xl,
                      paddingVertical: theme.spacing.sm,
                      paddingHorizontal: theme.spacing.md,
                    }}
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('today.cardDraw')}
                      onPress={() => openCompose('draw')}
                      style={{
                        alignItems: 'center',
                        gap: theme.spacing.xs,
                      }}
                    >
                      <PlayTileIcon name="pencil" size={26} />
                      <AppText variant="caption" numberOfLines={1}>
                        {t('today.cardDraw')}
                      </AppText>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('play.tiles.coDraw.title')}
                      onPress={() => {
                        setDrawMenuOpen(false);
                        navigation.navigate('CoDraw');
                      }}
                      style={{
                        alignItems: 'center',
                        gap: theme.spacing.xs,
                      }}
                    >
                      <PlayTileIcon name="telepathy" size={26} />
                      <AppText variant="caption" numberOfLines={1}>
                        {t('play.tiles.coDraw.title')}
                      </AppText>
                    </Pressable>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${t('today.cardDraw')} / ${t(
                      'play.tiles.coDraw.title',
                    )}`}
                    accessibilityState={{ expanded: drawMenuOpen }}
                    onPress={() => setDrawMenuOpen(open => !open)}
                    style={todayCardStyle}
                  >
                    <PlayTileIcon name="pencil" size={44} />
                    <AppText variant="label" color={glassInk} numberOfLines={1}>
                      {t('today.cardDraw')}
                    </AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('today.cardSnap')}
                    onPress={() => openCompose('snap')}
                    style={todayCardStyle}
                  >
                    <PlayTileIcon name="camera" size={44} />
                    <AppText variant="label" color={glassInk} numberOfLines={1}>
                      {t('today.cardSnap')}
                    </AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('today.cardSetMood')}
                    onPress={() => openCompose('mood')}
                    style={todayCardStyle}
                  >
                    <PlayTileIcon name="face" size={44} />
                    <AppText variant="label" color={glassInk} numberOfLines={1}>
                      {t('today.cardSetMood')}
                    </AppText>
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          )}
          <WidgetBloomPopup
            visible={widgetOpen && !composing}
            onClose={() => setWidgetOpen(false)}
          >
            <WidgetPreviewCard
              strokes={showReceivedSnap ? [] : receivedDoodleStrokes ?? strokes}
              snap={null}
              photoUrl={showReceivedSnap ? snapPhotoUrl : null}
              moodLabel={partnerMoodText}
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
