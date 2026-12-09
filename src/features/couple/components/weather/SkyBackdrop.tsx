import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useReducedMotion } from '../../../../shared/hooks/useReducedMotion';
import { skyScene, type GoogleWeatherId } from '../../model/googleWeather';

interface SkyBackdropProps {
  condition: GoogleWeatherId;
}

export function SkyBackdrop({ condition }: SkyBackdropProps) {
  const scene = skyScene(condition);
  const reducedMotion = useReducedMotion();
  const drift = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      drift.value = 0.4;
      return;
    }
    drift.value = withRepeat(
      withTiming(1, { duration: 16000, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [drift, reducedMotion]);

  const glow = useAnimatedStyle(() => ({
    opacity: 0.55,
    transform: [
      { translateX: -40 + drift.value * 90 },
      { translateY: -20 + drift.value * 50 },
      { scale: 1.05 + drift.value * 0.12 },
    ],
  }));
  const mist = useAnimatedStyle(() => ({
    opacity: 0.42,
    transform: [
      { translateX: 50 - drift.value * 110 },
      { translateY: 30 - drift.value * 40 },
      { scale: 1.1 - drift.value * 0.08 },
    ],
  }));

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={`sky-${condition}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={scene.glow} />
            <Stop offset="0.42" stopColor={scene.base} />
            <Stop offset="1" stopColor={scene.mist} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#sky-${condition})`} />
      </Svg>
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: -90,
            left: -30,
            width: 280,
            height: 280,
            borderRadius: 140,
            backgroundColor: scene.glow,
          },
          glow,
        ]}
      />
      <Animated.View
        style={[
          {
            position: 'absolute',
            right: -70,
            bottom: 80,
            width: 340,
            height: 340,
            borderRadius: 170,
            backgroundColor: scene.mist,
          },
          mist,
        ]}
      />
    </View>
  );
}
