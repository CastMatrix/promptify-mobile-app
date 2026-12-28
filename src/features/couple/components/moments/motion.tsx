import { useEffect, type ReactNode } from 'react';
import {
  Pressable,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '../../../../design-system/components';

/** A pressable that gives slightly under the finger and springs back. */
export function PressScale({
  children,
  style,
  containerStyle,
  onPressIn,
  onPressOut,
  ...props
}: Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <Pressable
      accessibilityRole="button"
      style={containerStyle}
      onPressIn={event => {
        if (!reducedMotion) {
          scale.value = withTiming(0.96, { duration: 90 });
        }
        onPressIn?.(event);
      }}
      onPressOut={event => {
        scale.value = withSpring(1, { damping: 12, stiffness: 260 });
        onPressOut?.(event);
      }}
      {...props}
    >
      <Animated.View style={[style, animated]}>{children}</Animated.View>
    </Pressable>
  );
}

/** A heart that beats softly, used to join the two partner photos. */
export function BeatingHeart({ size = 16 }: { size?: number }) {
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!reducedMotion) {
      scale.value = withRepeat(
        withSequence(
          withTiming(1.22, { duration: 180 }),
          withTiming(1, { duration: 200 }),
          withTiming(1.14, { duration: 160 }),
          withTiming(1, { duration: 1100 }),
        ),
        -1,
      );
    }
    return () => cancelAnimation(scale);
  }, [reducedMotion, scale]);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <Animated.View style={animated}>
      <AppText style={{ fontSize: size, lineHeight: size * 1.3 }}>❤️</AppText>
    </Animated.View>
  );
}

const FLIGHTS = [
  { x: -70, y: -120, size: 22, delay: 0, turn: -18 },
  { x: -34, y: -170, size: 16, delay: 80, turn: 12 },
  { x: 4, y: -140, size: 26, delay: 30, turn: -6 },
  { x: 40, y: -180, size: 18, delay: 110, turn: 16 },
  { x: 76, y: -115, size: 22, delay: 60, turn: 22 },
];

/** Hearts that lift away from the centre each time `trigger` grows. */
export function HeartBurst({ trigger }: { trigger: number }) {
  const reducedMotion = useReducedMotion();
  if (trigger === 0 || reducedMotion) {
    return null;
  }
  return (
    <View
      key={trigger}
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {FLIGHTS.map(flight => (
        <FlyingHeart key={flight.x} {...flight} />
      ))}
    </View>
  );
}

function FlyingHeart({ x, y, size, delay, turn }: (typeof FLIGHTS)[number]) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, { duration: 1000, easing: Easing.out(Easing.quad) }),
    );
  }, [delay, progress]);
  const animated = useAnimatedStyle(() => ({
    opacity: progress.value < 0.6 ? 1 : (1 - progress.value) / 0.4,
    transform: [
      { translateX: x * progress.value },
      { translateY: y * progress.value },
      { rotate: `${turn * progress.value}deg` },
      { scale: Math.min(1, progress.value * 4) },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute' }, animated]}>
      <AppText style={{ fontSize: size, lineHeight: size * 1.3 }}>❤️</AppText>
    </Animated.View>
  );
}
