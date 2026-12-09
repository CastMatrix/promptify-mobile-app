import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';

import { AppButton, AppText } from '../../../design-system/components';
import { useToast } from '../../../design-system/components/AppToast';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import {
  HAPTIC_OPTIONS,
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
    toast.show(`${hapticTitle(pattern)} sent to ${partner}`);
  };

  return (
    <View
      style={{
        gap: theme.spacing.md,
        backgroundColor: theme.mode === 'dark' ? '#1E2A3A' : '#F3F7FF',
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        overflow: 'hidden',
        ...theme.shadows.sm,
      }}
    >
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
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {HAPTIC_OPTIONS.map(option => {
          const selected = pulses.lastSentPattern === option.id;
          return (
            <AppButton
              key={option.id}
              label={`${option.emoji} ${option.label}`}
              variant={selected ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => send(option.id)}
            />
          );
        })}
      </View>
      <AppButton
        label="Simulate Incoming Pulse"
        variant="secondary"
        onPress={receiveHaptic}
      />
    </View>
  );
}
