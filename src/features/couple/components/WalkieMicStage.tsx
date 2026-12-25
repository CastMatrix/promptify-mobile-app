import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { AppIcon, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';

export function WalkieMicStage({
  headline,
  caption,
  connectedLabel,
  connected,
  speaking,
}: {
  headline: string;
  caption: string | null;
  connectedLabel: string;
  connected: boolean;
  speaking: boolean;
}) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const breath = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) {
      breath.value = 1;
      return;
    }
    breath.value = withRepeat(withTiming(1.045, { duration: 1800 }), -1, true);
  }, [breath, reducedMotion]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breath.value }],
    opacity: 0.55 + (breath.value - 1) * 6,
  }));

  return (
    <View
      style={{
        flexGrow: 1,
        minHeight: 312,
        borderRadius: 28,
        overflow: 'hidden',
        ...theme.shadows.md,
      }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 320 360"
        preserveAspectRatio="none"
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      >
        <Defs>
          <LinearGradient id="walkie-card" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#9B6AF0" />
            <Stop offset="0.55" stopColor="#7A4FE0" />
            <Stop offset="1" stopColor="#C48AD8" />
          </LinearGradient>
        </Defs>
        <Rect width="320" height="360" fill="url(#walkie-card)" />
        <Path
          d="M0 292 C70 262 120 286 170 300 C230 318 270 286 320 304 L320 360 L0 360 Z"
          fill="rgba(255,255,255,0.12)"
        />
      </Svg>

      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.xl,
          paddingVertical: theme.spacing.xl,
          gap: theme.spacing.md,
        }}
      >
        <View
          style={{
            width: 148,
            height: 148,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Animated.View
            style={[
              {
                position: 'absolute',
                width: 148,
                height: 148,
                borderRadius: 74,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.28)',
              },
              ringStyle,
            ]}
          />
          <View
            style={{
              position: 'absolute',
              width: 116,
              height: 116,
              borderRadius: 58,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.34)',
            }}
          />
          <View
            style={{
              width: 84,
              height: 84,
              borderRadius: 42,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.16)',
            }}
          >
            <AppIcon name="mic" size="lg" color="#FFFFFF" />
          </View>
          {speaking ? (
            <>
              <Wave side="left" />
              <Wave side="right" />
            </>
          ) : null}
        </View>

        <AppText variant="title" color="#FFFFFF" align="center">
          {headline}
        </AppText>
        {caption ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.sm,
            }}
          >
            <View
              style={{
                width: 7,
                height: 7,
                borderRadius: 4,
                backgroundColor: connected
                  ? '#7DDBA3'
                  : 'rgba(255,255,255,0.55)',
              }}
            />
            <AppText variant="caption" color="rgba(255,255,255,0.86)">
              {caption}
            </AppText>
          </View>
        ) : null}
        <View
          style={{
            borderRadius: theme.radius.pill,
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.xs,
            backgroundColor: 'rgba(255,255,255,0.14)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.22)',
          }}
        >
          <AppText variant="caption" color="#FFFFFF">
            {connectedLabel}
          </AppText>
        </View>
      </View>
    </View>
  );
}

function Wave({ side }: { side: 'left' | 'right' }) {
  return (
    <View
      style={{
        position: 'absolute',
        [side]: 4,
        gap: 4,
        alignItems: 'center',
      }}
    >
      <View
        style={{
          width: 10,
          height: 18,
          borderRadius: 8,
          borderWidth: 1.5,
          borderColor: 'rgba(255,255,255,0.7)',
          borderLeftWidth: side === 'left' ? 0 : 1.5,
          borderRightWidth: side === 'right' ? 0 : 1.5,
        }}
      />
    </View>
  );
}
