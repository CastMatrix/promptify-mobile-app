import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';

import { AppButton, AppText } from '../../../design-system/components';
import { useToast } from '../../../design-system/components/AppToast';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { realtimeClient } from '../../../core/realtime/socketClient';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import {
  HAPTIC_OPTIONS,
  hapticMeaning,
  hapticTitle,
  playHapticPattern,
} from '../model/haptics';
import type { HapticPattern } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

export function HapticPulseCard() {
  const theme = useTheme();
  const toast = useToast();
  const reducedMotion = useReducedMotion();
  const partner = useCoupleStore(state => state.partner);
  const pulses = useCoupleStore(state => state.hapticPulses);
  const sendHaptic = useCoupleStore(state => state.sendHaptic);
  const receiveHaptic = useCoupleStore(state => state.receiveHaptic);
  const ripple = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!pulses.incomingPulseActive || reducedMotion) {
      ripple.setValue(0);
      return undefined;
    }
    ripple.setValue(0);
    const animation = Animated.loop(
      Animated.timing(ripple, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [pulses.incomingPulseActive, reducedMotion, ripple]);

  const send = (pattern: HapticPattern) => {
    sendHaptic(pattern);
    playHapticPattern(pattern);
    const title = hapticTitle(pattern);
    realtimeClient
      .request<{ delivered: boolean }>('haptic:send', { pattern })
      .then(ack =>
        toast.show(
          ack.delivered
            ? `${title} sent to ${partner}`
            : `${title} will reach ${partner} when they are back`,
        ),
      )
      .catch(() => toast.show(`${title} sent to ${partner}`));
  };

  return (
    <View style={{ gap: theme.spacing.md }}>
      <AppText variant="label">Thinking of You</AppText>
      <View style={{ alignItems: 'flex-start', justifyContent: 'center' }}>
        {pulses.incomingPulseActive ? (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              width: 72,
              height: 72,
              borderRadius: 36,
              borderWidth: 2,
              borderColor: theme.colors.primary,
              opacity: ripple.interpolate({
                inputRange: [0, 1],
                outputRange: [0.7, 0],
              }),
              transform: [
                {
                  scale: ripple.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.6, 1.8],
                  }),
                },
              ],
            }}
          />
        ) : null}
        <AppText variant="title">Haptic tap</AppText>
      </View>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {hapticMeaning(
          pulses.incomingPulseActive
            ? pulses.lastReceivedPattern
            : pulses.lastSentPattern,
        )}
      </AppText>
      <View
        style={{
          alignSelf: 'stretch',
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: theme.spacing.sm,
        }}
      >
        {HAPTIC_OPTIONS.map(option => (
          <HapticOptionButton
            key={option.id}
            option={option}
            selected={pulses.lastSentPattern === option.id}
            reducedMotion={reducedMotion}
            onPress={() => send(option.id)}
          />
        ))}
      </View>
      <AppButton
        label="Simulate Incoming Pulse"
        variant="secondary"
        onPress={() => {
          receiveHaptic(pulses.lastSentPattern);
          playHapticPattern(pulses.lastSentPattern);
        }}
      />
    </View>
  );
}

/**
 * The little glyph that floats away when a pattern is tapped: a heart
 * drifting up, a kiss mark, the dove flying off. `fly` travels sideways
 * like flight; the rest simply rise and fade. Hand-authored Lottie
 * stand-ins live in ../assets/lottie (see scripts/gen-haptic-lottie.mjs)
 * ready to swap in when designed assets arrive.
 */
const FLOATERS: Record<HapticPattern, { glyph: string; fly: boolean }> = {
  heartbeat: { glyph: '💗', fly: false },
  kiss: { glyph: '💋', fly: false },
  hug: { glyph: '🤗', fly: false },
  miss_you: { glyph: '💌', fly: false },
  love_you: { glyph: '❤️', fly: false },
  good_night: { glyph: '🌙', fly: false },
  gentle_touch: { glyph: '✨', fly: false },
  reassurance: { glyph: '🕊️', fly: true },
};

function HapticOptionButton({
  option,
  selected,
  reducedMotion,
  onPress,
}: {
  option: (typeof HAPTIC_OPTIONS)[number];
  selected: boolean;
  reducedMotion: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const float = useRef(new Animated.Value(0)).current;
  const floater = FLOATERS[option.id];

  const startFloat = () => {
    if (reducedMotion) {
      return;
    }
    float.setValue(0);
    Animated.timing(float, {
      toValue: 1,
      duration: 1150,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  const pressIn = () => {
    if (reducedMotion) {
      return;
    }
    Animated.timing(scale, {
      toValue: 0.93,
      duration: 90,
      useNativeDriver: true,
    }).start();
  };

  const pressOut = () => {
    if (reducedMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue: 1,
      friction: 5,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={option.label}
      accessibilityHint={option.meaning}
      accessibilityState={{ selected }}
      onPress={() => {
        startFloat();
        onPress();
      }}
      onPressIn={pressIn}
      onPressOut={pressOut}
      style={({ pressed }) => ({
        width: '47%',
        minHeight: 72,
        justifyContent: 'center',
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        borderColor: selected ? theme.colors.primary : theme.colors.border,
        backgroundColor: selected
          ? 'rgba(255,107,107,0.14)'
          : pressed
          ? theme.colors.overlay
          : theme.colors.surface,
      })}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -14,
          alignSelf: 'center',
          opacity: float.interpolate({
            inputRange: [0, 0.15, 0.7, 1],
            outputRange: [0, 1, 1, 0],
          }),
          transform: [
            {
              translateY: float.interpolate({
                inputRange: [0, 1],
                outputRange: [0, floater.fly ? -42 : -66],
              }),
            },
            {
              translateX: float.interpolate({
                inputRange: [0, 1],
                outputRange: [0, floater.fly ? 64 : 12],
              }),
            },
            {
              rotate: float.interpolate({
                inputRange: [0, 1],
                outputRange: floater.fly
                  ? ['0deg', '14deg']
                  : ['-8deg', '10deg'],
              }),
            },
            {
              scale: float.interpolate({
                inputRange: [0, 0.25, 1],
                outputRange: [0.55, 1.15, 1],
              }),
            },
          ],
        }}
      >
        <AppText style={{ fontSize: 27, lineHeight: 32 }}>
          {floater.glyph}
        </AppText>
      </Animated.View>
      <Animated.View
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          paddingVertical: theme.spacing.sm,
          paddingHorizontal: theme.spacing.xs,
          transform: [{ scale }],
        }}
      >
        <AppText variant="label" color={theme.colors.text} align="center">
          {`${option.emoji}  ${option.label}`}
        </AppText>
        <AppText
          variant="caption"
          color={theme.colors.textSecondary}
          numberOfLines={2}
          align="center"
        >
          {option.meaning}
        </AppText>
      </Animated.View>
    </Pressable>
  );
}
