import LottieView from 'lottie-react-native';
import { View } from 'react-native';

import { useReducedMotion } from '../../../../shared/hooks/useReducedMotion';

const CUTE_CAT = require('../../assets/lottie/cute-cat.json');

export const WEATHER_CAT_SIZE = 56;
/** How far the cat sits above the card so it reads as sleeping on the top edge. */
export const WEATHER_CAT_OVERHANG = 34;

export function WeatherSleepCat() {
  const reducedMotion = useReducedMotion();

  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        top: 0,
        right: 10,
        width: WEATHER_CAT_SIZE,
        height: WEATHER_CAT_SIZE,
        zIndex: 2,
      }}
    >
      <LottieView
        source={CUTE_CAT}
        autoPlay={!reducedMotion}
        loop={!reducedMotion}
        progress={reducedMotion ? 0 : undefined}
        resizeMode="contain"
        style={{ width: WEATHER_CAT_SIZE, height: WEATHER_CAT_SIZE }}
      />
    </View>
  );
}
