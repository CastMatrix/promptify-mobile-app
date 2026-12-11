import { Animated, Image, ScrollView, View } from 'react-native';
import { useEffect, useRef } from 'react';

import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppText } from '../../../design-system/components';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import { petStageLabel, petTitle } from './CompanionPetCard';
import { strokeViewBox } from '../model/doodle';
import { fontPreset, FRAME_CHOICES, frameChrome } from '../model/widgetStyle';
import { WEATHER_LOOK } from '../model/viralCopy';
import type { SnapPreset, Stroke } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';
import { StrokeSketch } from './StrokeSketch';
import { VoiceStickerPill } from './VoiceStickerPill';

interface WidgetPreviewCardProps {
  strokes: Stroke[];
  snap: SnapPreset | null;
  /** Signed URL of the partner's latest snap photo, shown instead of the preset label. */
  photoUrl?: string | null;
  moodLabel?: string | null;
  height: number;
  caption?: string;
  popover?: boolean;
}

export function WidgetPreviewCard({
  strokes,
  snap,
  photoUrl,
  moodLabel,
  height,
  caption,
  popover = false,
}: WidgetPreviewCardProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const telemetry = useCoupleStore(state => state.partnerTelemetry);
  const sleep = useCoupleStore(state => state.sleepState);
  const voiceNotes = useCoupleStore(state => state.voiceNotes);
  const pet = useCoupleStore(state => state.companionPet);
  const track = useCoupleStore(state => state.nowPlaying);
  const flight = useCoupleStore(state => state.flightTracker);
  const widgetTheme = useCoupleStore(state => state.widgetTheme);
  const throwbacks = useCoupleStore(state => state.throwbacks);
  const pinnedThrowbackId = useCoupleStore(state => state.pinnedThrowbackId);
  const pinned = throwbacks.find(item => item.id === pinnedThrowbackId) ?? null;
  const frameBadge =
    FRAME_CHOICES.find(option => option.id === widgetTheme.activeFrame)
      ?.badge ?? 'Classic';
  const captionFont = fontPreset(widgetTheme.fontStyle);
  const weather = useCoupleStore(state => state.moodWeather);
  const badge = useCoupleStore(state => state.redHandedBadge);
  const suitcase = useCoupleStore(state => state.petSuitcase);
  const scratch = useCoupleStore(state => state.scratchOff);
  const heart = useCoupleStore(state => state.halfHeartPair);
  const dinner = useCoupleStore(state => state.dinnerTable);
  const weatherLook = WEATHER_LOOK[weather.weatherMode];
  const badgeShort = {
    scrolling: 'Reels 👀',
    coding: 'VS Code 💻',
    late_night: 'Past 2 AM 🚨',
  }[badge.category];
  let foilLabel: string | null = null;
  if (scratch.isScratched) {
    foilLabel = scratch.secretCaption;
  } else if (scratch.scratchPercent > 0) {
    foilLabel = `Foil ${scratch.scratchPercent}%`;
  }
  const heartLabel = heart.phonesSnappedTogether
    ? `${heart.motif} together`
    : `${heart.motif} split`;
  const viralBits = [
    badge.optIn ? badgeShort : null,
    suitcase.suitcasePacked ? 'Suitcase packed' : null,
    dinner.userEatingNow || dinner.partnerEatingNow ? '🕯️ Table lit' : null,
    foilLabel,
    heartLabel,
  ].filter((bit): bit is string => bit !== null);
  const incoming = useCoupleStore(
    state => state.hapticPulses.incomingPulseActive,
  );
  const voice = voiceNotes[0];
  const lowBattery = telemetry.batteryLevel <= 15;
  const steps =
    telemetry.stepsToday >= 1000
      ? `${(telemetry.stepsToday / 1000).toFixed(1)}k`
      : String(telemetry.stepsToday);
  const sleepLabel =
    sleep.status === 'sleeping'
      ? '🌙 Sleeping'
      : sleep.status === 'good_morning'
      ? '☀️ Good morning'
      : null;
  const ripple = useRef(new Animated.Value(0)).current;
  const showSnap = !photoUrl && Boolean(snap) && strokes.length === 0;

  useEffect(() => {
    if (!incoming || reducedMotion) {
      ripple.setValue(0);
      return undefined;
    }
    const animation = Animated.loop(
      Animated.timing(ripple, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [incoming, reducedMotion, ripple]);

  const details = (
    <>
      <AppText variant="caption">
        {`${petTitle(pet)} · ${petStageLabel(pet.level)} · 🔥 ${
          pet.streakDays
        }d`}
      </AppText>
      <AppText variant="caption">
        {`🎵 ${track.trackTitle} · ${track.artist}`}
      </AppText>
      <AppText variant="caption" style={captionFont}>
        {`✈ ${flight.flightNumber} ${flight.originCode} → ${flight.destinationCode} · ${flight.progressPercent}%`}
      </AppText>
      {pinned ? (
        <AppText variant="caption" style={captionFont}>
          {`On this day · ${pinned.title}`}
        </AppText>
      ) : null}
      <AppText variant="caption" style={captionFont} color={weatherLook.accent}>
        {`${weatherLook.label} · ${viralBits.join(' · ')}`}
      </AppText>
      {caption ? (
        <AppText
          variant="caption"
          color={theme.colors.textSecondary}
          style={captionFont}
        >
          {caption}
        </AppText>
      ) : null}
    </>
  );

  const preview = (
    <View style={{ gap: popover ? 0 : theme.spacing.sm }}>
      {popover ? null : (
        <View
          style={{
            height: 8,
            borderRadius: theme.radius.pill,
            backgroundColor: weatherLook.wash,
          }}
        />
      )}
      <View
        style={{
          height,
          overflow: 'hidden',
          backgroundColor: snap?.color ?? theme.colors.surface,
          ...(popover
            ? {
                borderTopLeftRadius: theme.radius.xl,
                borderTopRightRadius: theme.radius.xl,
              }
            : {
                ...frameChrome(widgetTheme.activeFrame, theme.colors.border),
                ...theme.shadows.md,
              }),
        }}
      >
        {photoUrl ? (
          <Image
            source={{ uri: photoUrl }}
            style={{ flex: 1 }}
            resizeMode="cover"
          />
        ) : showSnap && snap ? (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              padding: theme.spacing.lg,
            }}
          >
            <AppText variant="title">{snap.label}</AppText>
          </View>
        ) : (
          <View style={{ flex: 1, backgroundColor: theme.colors.surface }}>
            <StrokeSketch strokes={strokes} viewBox={strokeViewBox(strokes)} />
          </View>
        )}
        {incoming ? (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: theme.spacing.md,
              alignSelf: 'center',
              width: 64,
              height: 64,
              borderRadius: 32,
              borderWidth: 2,
              borderColor: theme.colors.primary,
              opacity: ripple.interpolate({
                inputRange: [0, 1],
                outputRange: [0.8, 0],
              }),
              transform: [
                {
                  scale: ripple.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.5, 1.6],
                  }),
                },
              ],
            }}
          />
        ) : null}
        <View
          style={{
            position: 'absolute',
            top: theme.spacing.sm,
            left: theme.spacing.sm,
            right: theme.spacing.sm,
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: theme.spacing.xs,
          }}
        >
          <View
            style={{
              borderRadius: theme.radius.pill,
              paddingHorizontal: theme.spacing.sm,
              paddingVertical: theme.spacing.xs,
              backgroundColor: theme.colors.secondary,
            }}
          >
            <AppText variant="caption" color={theme.colors.onSecondary}>
              {frameBadge}
            </AppText>
          </View>
          {telemetry.syncEnabled ? (
            <View
              style={{
                borderRadius: theme.radius.pill,
                paddingHorizontal: theme.spacing.sm,
                paddingVertical: theme.spacing.xs,
                backgroundColor: lowBattery
                  ? theme.colors.primary
                  : theme.colors.surface,
              }}
            >
              <AppText
                variant="caption"
                color={lowBattery ? theme.colors.onPrimary : theme.colors.text}
              >
                {`${telemetry.isCharging ? '⚡ ' : ''}${
                  telemetry.batteryLevel
                }%`}
              </AppText>
            </View>
          ) : null}
          {telemetry.syncEnabled ? (
            <View
              style={{
                borderRadius: theme.radius.pill,
                paddingHorizontal: theme.spacing.sm,
                paddingVertical: theme.spacing.xs,
                backgroundColor: theme.colors.surface,
              }}
            >
              <AppText variant="caption">{`👟 ${steps}`}</AppText>
            </View>
          ) : null}
          {sleepLabel ? (
            <View
              style={{
                borderRadius: theme.radius.pill,
                paddingHorizontal: theme.spacing.sm,
                paddingVertical: theme.spacing.xs,
                backgroundColor: theme.colors.secondary,
              }}
            >
              <AppText variant="caption" color={theme.colors.onSecondary}>
                {sleepLabel}
              </AppText>
            </View>
          ) : null}
        </View>
        {voice ? (
          <View
            style={{
              position: 'absolute',
              right: theme.spacing.sm,
              bottom: theme.spacing.sm,
              maxWidth: '70%',
            }}
          >
            <VoiceStickerPill note={voice} />
          </View>
        ) : null}
        {moodLabel ? (
          <View
            style={{
              position: 'absolute',
              left: theme.spacing.md,
              bottom: theme.spacing.md,
              backgroundColor: theme.colors.secondary,
              borderRadius: theme.radius.pill,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm,
            }}
          >
            <AppText variant="label" color={theme.colors.onSecondary}>
              {moodLabel}
            </AppText>
          </View>
        ) : null}
      </View>
      {popover ? (
        <ScrollView
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          style={{ maxHeight: 120 }}
          contentContainerStyle={{
            gap: theme.spacing.xs,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm,
          }}
        >
          {details}
        </ScrollView>
      ) : (
        details
      )}
    </View>
  );

  if (!popover) {
    return preview;
  }

  return (
    <View>
      <View
        style={{
          alignSelf: 'flex-end',
          marginRight: 18,
          marginBottom: -1,
          width: 0,
          height: 0,
          borderLeftWidth: 8,
          borderRightWidth: 8,
          borderBottomWidth: 10,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: theme.colors.surface,
        }}
      />
      <View
        style={{
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.xl,
          overflow: 'hidden',
          ...theme.shadows.md,
        }}
      >
        {preview}
      </View>
    </View>
  );
}
