import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';

const DISC = 188;
const CX = DISC / 2;

export function VinylPlayer({
  playing,
  label,
}: {
  playing: boolean;
  label: string;
}) {
  const reduced = useReducedMotion();
  const { t } = useTranslation();
  const spin = useSharedValue(0);
  const arm = useSharedValue(0);

  useEffect(() => {
    arm.value = withTiming(playing ? 1 : 0, {
      duration: reduced ? 1 : playing ? 720 : 480,
      easing: Easing.out(Easing.cubic),
    });
    if (!playing || reduced) {
      cancelAnimation(spin);
      return;
    }
    cancelAnimation(spin);
    const current = ((spin.value % 360) + 360) % 360;
    spin.value = current;
    spin.value = withRepeat(
      withTiming(current + 360, {
        duration: 3200,
        easing: Easing.linear,
      }),
      -1,
      false,
    );
  }, [arm, playing, reduced, spin]);

  const discStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  const armStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${32 - arm.value * 40}deg` }],
  }));

  const title =
    label.trim().length > 0 ? label.trim() : t('widgets.defaultMixtapeTitle');

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={
        playing
          ? t('widgets.vinylPlayingA11y', { title })
          : t('widgets.vinylPausedA11y', { title })
      }
      style={{
        width: 248,
        height: 210,
        alignSelf: 'center',
      }}
    >
      <Animated.View
        style={[
          {
            width: DISC,
            height: DISC,
            marginTop: 10,
            marginLeft: 8,
            borderRadius: DISC / 2,
            backgroundColor: '#16161A',
            overflow: 'hidden',
          },
          discStyle,
        ]}
      >
        <Svg width={DISC} height={DISC}>
          {[78, 68, 58, 48].map(radius => (
            <Circle
              key={radius}
              cx={CX}
              cy={CX}
              r={radius}
              stroke="rgba(255,255,255,0.16)"
              strokeWidth={1}
              fill="none"
            />
          ))}
          <Circle cx={CX} cy={CX} r={36} fill="#F6E7C1" />
          <Path
            d={`M${CX - 24} ${CX - 4}h48`}
            stroke="#FF6B6B"
            strokeWidth={3}
          />
          <Path
            d={`M${CX - 18} ${CX + 6}h36`}
            stroke="#A78BFA"
            strokeWidth={3}
          />
          <SvgText
            x={CX}
            y={CX - 12}
            fill="#3A2E28"
            fontSize={11}
            fontWeight="700"
            textAnchor="middle"
          >
            {title}
          </SvgText>
          <Circle cx={CX} cy={CX} r={4} fill="#16161A" />
        </Svg>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            top: 4,
            right: 18,
            width: 22,
            height: 132,
            alignItems: 'center',
            transformOrigin: 'top',
          },
          armStyle,
        ]}
      >
        <View
          style={{
            width: 16,
            height: 16,
            borderRadius: 8,
            backgroundColor: '#C9B59A',
            borderWidth: 3,
            borderColor: '#8C7860',
          }}
        />
        <View
          style={{
            width: 3,
            height: 86,
            marginTop: -2,
            backgroundColor: '#C9B59A',
            borderRadius: 2,
          }}
        />
        <View
          style={{
            width: 16,
            height: 12,
            marginTop: -2,
            borderRadius: 2,
            backgroundColor: '#2C2420',
          }}
        />
      </Animated.View>
    </View>
  );
}
