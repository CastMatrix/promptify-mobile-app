import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '../../../design-system/components';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';

const HEARTS = [
  { left: 18, delay: 0, size: 18 },
  { left: 54, delay: 800, size: 14 },
  { left: 36, delay: 1600, size: 22 },
];

function RisingHeart({
  left,
  delay,
  size,
  color,
}: {
  left: number;
  delay: number;
  size: number;
  color: string;
}) {
  const reduced = useReducedMotion();
  const rise = useSharedValue(reduced ? 0.5 : 0);

  useEffect(() => {
    if (reduced) {
      return undefined;
    }
    rise.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 2400, easing: Easing.out(Easing.quad) }),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(rise);
  }, [delay, reduced, rise]);

  const style = useAnimatedStyle(() => ({
    opacity:
      rise.value < 0.15 ? rise.value / 0.15 : 1 - (rise.value - 0.15) / 0.85,
    transform: [
      { translateY: -90 * rise.value },
      { translateX: Math.sin(rise.value * Math.PI * 2) * 6 },
      { scale: 0.7 + rise.value * 0.5 },
    ],
  }));

  return (
    <Animated.View style={[{ position: 'absolute', left, bottom: 0 }, style]}>
      <AppText style={{ fontSize: size, lineHeight: size + 4, color }}>
        ♥
      </AppText>
    </Animated.View>
  );
}

/** Floats over the turntable while both partners are on the same record. */
export function TogetherHearts({ color }: { color: string }) {
  return (
    <View
      pointerEvents="none"
      accessible={false}
      style={{
        position: 'absolute',
        right: 6,
        bottom: 24,
        width: 80,
        height: 110,
      }}
    >
      {HEARTS.map(heart => (
        <RisingHeart key={heart.delay} {...heart} color={color} />
      ))}
    </View>
  );
}
