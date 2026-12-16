import { useEffect, useRef } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../design-system/components';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import { hapticWheelLand, hapticWheelTick } from '../model/haptics';

export type WheelChoice = {
  label: string;
  fill: string;
  ink: string;
  secret?: string;
};

const INK = '#2C2420';
const HUB = '#FFF8F2';

function wedge(
  cx: number,
  cy: number,
  radius: number,
  start: number,
  end: number,
) {
  const s = (start * Math.PI) / 180;
  const e = (end * Math.PI) / 180;
  const x1 = cx + radius * Math.cos(s);
  const y1 = cy + radius * Math.sin(s);
  const x2 = cx + radius * Math.cos(e);
  const y2 = cy + radius * Math.sin(e);
  const large = end - start > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`;
}

export function DecisionWheel({
  choices,
  spinId,
  resetId,
  targetIndex,
  onLand,
}: {
  choices: WheelChoice[];
  spinId: number;
  resetId: number;
  targetIndex: number | null;
  onLand: (index: number) => void;
}) {
  const reduced = useReducedMotion();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const size = Math.min(320, Math.max(220, width - 72));
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 10;
  const rotation = useSharedValue(0);
  const slice = useSharedValue(360 / Math.max(choices.length, 1));
  const spinning = useSharedValue(false);
  const lastTickSlice = useSharedValue(-1);
  const onLandRef = useRef(onLand);
  const targetRef = useRef(targetIndex);
  const countRef = useRef(choices.length);
  const generation = useRef(0);
  onLandRef.current = onLand;
  targetRef.current = targetIndex;
  countRef.current = choices.length;

  const choiceKey = choices.map(choice => choice.label).join('|');

  useEffect(() => {
    slice.value = 360 / Math.max(choices.length, 1);
    rotation.value = 0;
  }, [choiceKey, choices.length, rotation, slice]);

  useEffect(() => {
    if (resetId === 0) {
      return;
    }
    generation.current += 1;
    cancelAnimation(rotation);
    spinning.value = false;
    rotation.value = 0;
  }, [resetId, rotation, spinning]);

  useEffect(() => {
    if (spinId === 0) {
      return;
    }
    const index = targetRef.current;
    const count = countRef.current;
    const land = onLandRef.current;
    const token = generation.current;
    if (index === null || count < 2 || index < 0 || index >= count) {
      return;
    }
    const span = 360 / count;
    const targetMod = (((-index * span) % 360) + 360) % 360;
    const current = rotation.value;
    const currentMod = ((current % 360) + 360) % 360;
    let delta = targetMod - currentMod;
    if (delta <= 0) {
      delta += 360;
    }
    const next = current + delta + 360 * 6;
    spinning.value = !reduced;
    lastTickSlice.value = -1;
    const landIfCurrent = (landedIndex: number) => {
      if (generation.current !== token) {
        return;
      }
      spinning.value = false;
      hapticWheelLand();
      land(landedIndex);
    };
    rotation.value = withTiming(
      next,
      {
        duration: reduced ? 1 : 4800,
        easing: Easing.out(Easing.cubic),
      },
      finished => {
        if (finished) {
          runOnJS(landIfCurrent)(index);
        }
      },
    );
  }, [lastTickSlice, reduced, rotation, spinId, spinning]);

  const wheelStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const pointerStyle = useAnimatedStyle(() => {
    const span = slice.value;
    const into = ((rotation.value % span) + span) % span;
    const edge = Math.min(into, span - into);
    const kick = edge < 14 ? ((14 - edge) / 14) * 12 : 0;
    const sign = into < span / 2 ? 1 : -1;
    return {
      transform: [{ rotate: `${kick * sign}deg` }],
    };
  });

  // Ratchet ticks as slices pass the pointer; silent while the wheel rests.
  useAnimatedReaction(
    () => ({
      rotation: rotation.value,
      spinning: spinning.value,
      span: slice.value,
    }),
    current => {
      if (!current.spinning || current.span <= 0) {
        return;
      }
      const index = Math.floor(
        (((current.rotation % 360) + 360) % 360) / current.span,
      );
      if (index !== lastTickSlice.value) {
        lastTickSlice.value = index;
        runOnJS(hapticWheelTick)();
      }
    },
  );

  const span = 360 / Math.max(choices.length, 1);

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={t('roulette.frameTitle')}
      style={{ width: size, height: size, alignSelf: 'center' }}
    >
      <Animated.View style={[{ width: size, height: size }, wheelStyle]}>
        <Svg width={size} height={size}>
          {choices.map((choice, index) => {
            const start = -90 - span / 2 + index * span;
            return (
              <Path
                key={`slice-${choice.label}-${index}`}
                d={wedge(cx, cy, radius, start, start + span)}
                fill={choice.fill}
                stroke={HUB}
                strokeWidth={2}
              />
            );
          })}
          {choices.map((choice, index) => {
            const mid = -90 + index * span;
            const rad = (mid * Math.PI) / 180;
            const labelR = radius * 0.64;
            return (
              <SvgText
                key={`label-${choice.label}-${index}`}
                x={cx + Math.cos(rad) * labelR}
                y={cy + Math.sin(rad) * labelR + 4}
                fill={choice.ink}
                fontSize={13}
                fontWeight="600"
                textAnchor="middle"
              >
                {choice.label}
              </SvgText>
            );
          })}
        </Svg>
      </Animated.View>
      <Svg
        width={size}
        height={size}
        style={{ position: 'absolute', top: 0, left: 0 }}
        pointerEvents="none"
      >
        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={INK}
          strokeWidth={6}
          fill="none"
        />
      </Svg>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: HUB,
          borderWidth: 4,
          borderColor: INK,
          top: cy - 36,
          left: cx - 36,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppText variant="title" color="#FF6B6B">
          ♥
        </AppText>
      </View>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            top: 0,
            left: cx - 14,
            width: 28,
            height: 24,
            alignItems: 'center',
            transformOrigin: 'top',
          },
          pointerStyle,
        ]}
      >
        <View
          style={{
            width: 0,
            height: 0,
            borderLeftWidth: 12,
            borderRightWidth: 12,
            borderTopWidth: 20,
            borderLeftColor: 'transparent',
            borderRightColor: 'transparent',
            borderTopColor: INK,
          }}
        />
      </Animated.View>
    </View>
  );
}
