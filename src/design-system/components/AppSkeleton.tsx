import { useEffect } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useReducedMotion } from '../../shared/hooks/useReducedMotion';
import { useTheme } from '../themes/ThemeContext';

interface AppSkeletonProps {
  height?: number;
  width?: ViewStyle['width'];
}

export function AppSkeleton({ height = 16, width = '100%' }: AppSkeletonProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 0.7;
      return;
    }
    opacity.value = withRepeat(withTiming(1, { duration: 800 }), -1, true);
  }, [opacity, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={animatedStyle}>
      <View
        accessibilityElementsHidden
        style={{
          height,
          width,
          borderRadius: theme.radius.sm,
          backgroundColor: theme.colors.disabled,
        }}
      />
    </Animated.View>
  );
}
