import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useReducedMotion } from '../../../../shared/hooks/useReducedMotion';
import type { SkyConditionId } from '../../../location/model/types';
import {
  isNightCondition,
  skyConditionById,
  SUN_CONDITIONS,
} from '../../model/skyCondition';

interface SkyBackdropProps {
  condition: SkyConditionId;
  /** 0 at new moon, 0.5 at full moon; null by day. */
  moonPhase?: number | null;
  /**
   * Card-sized scene (inside the weather card): fills the parent box and
   * shrinks/repositions the sun, moon and glows for a small canvas.
   * Default is the full-screen scene.
   */
  compact?: boolean;
}

const RAY_INDEXES = Array.from({ length: 8 }, (_, index) => index);

export function SkyBackdrop({
  condition,
  moonPhase,
  compact = false,
}: SkyBackdropProps) {
  // Full window height (not just the screen content area) so the sky
  // bleeds behind the floating tab bar to the very bottom of the screen.
  const { height: windowHeight } = useWindowDimensions();
  const info = skyConditionById(condition);
  const scene = info.scene;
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

  const showSun = SUN_CONDITIONS.has(condition);
  const showMoon = isNightCondition(condition) && moonPhase != null;

  return (
    <View
      pointerEvents="none"
      style={
        compact
          ? { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }
          : {
              position: 'absolute',
              top: 0,
              right: 0,
              left: 0,
              height: windowHeight,
            }
      }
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
            top: compact ? -52 : -90,
            left: compact ? -38 : -30,
            width: compact ? 128 : 280,
            height: compact ? 128 : 280,
            borderRadius: compact ? 64 : 140,
            backgroundColor: scene.glow,
          },
          glow,
        ]}
      />
      <Animated.View
        style={[
          {
            position: 'absolute',
            right: compact ? -44 : -70,
            bottom: compact ? -58 : 80,
            width: compact ? 150 : 340,
            height: compact ? 150 : 340,
            borderRadius: compact ? 75 : 170,
            backgroundColor: scene.mist,
          },
          mist,
        ]}
      />
      {showSun ? (
        <SunDisc
          condition={condition}
          glowColor={scene.glow}
          compact={compact}
        />
      ) : null}
      {showMoon ? (
        <MoonDisc phase={moonPhase ?? 0.5} compact={compact} />
      ) : null}
    </View>
  );
}

/**
 * The sun sits still: top-right on clear days, low at the horizon for
 * sunrise (left) and sunset (right). Rays are drawn static, never spinning.
 */
function SunDisc({
  condition,
  glowColor,
  compact = false,
}: {
  condition: SkyConditionId;
  glowColor: string;
  compact?: boolean;
}) {
  const { width } = useWindowDimensions();
  const low = condition === 'sunrise' || condition === 'sunset';
  const golden = low || condition === 'extreme-heat';
  const coreColor = golden ? '#FFCE7A' : '#FFE9A8';
  const centerX =
    condition === 'sunrise'
      ? width * 0.18
      : condition === 'sunset'
      ? width * 0.82
      : width - 84;
  const centerY = low ? 252 : 96;

  return (
    <View
      style={
        compact
          ? {
              position: 'absolute',
              width: 140,
              height: 140,
              transform: [{ scale: 0.55 }],
              ...(condition === 'sunrise'
                ? { left: -12, bottom: -38 }
                : condition === 'sunset'
                ? { right: -12, bottom: -38 }
                : { right: -9, top: -24 }),
            }
          : {
              position: 'absolute',
              left: centerX - 70,
              top: centerY - 70,
              width: 140,
              height: 140,
            }
      }
    >
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: 140,
          height: 140,
          borderRadius: 70,
          backgroundColor: glowColor,
          opacity: 0.35,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: 140,
          height: 140,
        }}
      >
        {RAY_INDEXES.map(index => (
          <View
            key={index}
            style={{
              position: 'absolute',
              left: 68,
              top: 22,
              width: 4,
              height: 96,
              borderRadius: 2,
              backgroundColor: 'rgba(255,224,138,0.85)',
              transform: [{ rotate: `${index * 45}deg` }],
            }}
          />
        ))}
      </View>
      <View
        style={{
          position: 'absolute',
          top: 34,
          left: 34,
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: coreColor,
        }}
      />
    </View>
  );
}

/** A pale disc with the night side sliding across it as the phase advances. */
function MoonDisc({
  phase,
  compact = false,
}: {
  phase: number;
  compact?: boolean;
}) {
  const size = 76;
  const shadowOffset = -(size / 2) * (1 - Math.cos(2 * Math.PI * phase));

  return (
    <View
      style={
        compact
          ? {
              position: 'absolute',
              top: -12,
              right: -6,
              width: size + 48,
              height: size + 48,
              transform: [{ scale: 0.62 }],
            }
          : {
              position: 'absolute',
              top: 52,
              right: 40,
              width: size + 48,
              height: size + 48,
            }
      }
    >
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: size + 48,
          height: size + 48,
          borderRadius: (size + 48) / 2,
          backgroundColor: 'rgba(220,228,255,0.16)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 24,
          left: 24,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#EFEAD8',
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: shadowOffset,
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: 'rgba(16,24,46,0.96)',
          }}
        />
      </View>
    </View>
  );
}
