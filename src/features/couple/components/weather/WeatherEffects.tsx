import { useEffect, useMemo } from 'react';
import { useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useReducedMotion } from '../../../../shared/hooks/useReducedMotion';
import type { SkyConditionId } from '../../../location/model/types';
import { isNightCondition, SKY_EFFECTS } from '../../model/skyCondition';

const INDEXES = Array.from({ length: 44 }, (_, index) => index);

interface WeatherEffectsProps {
  condition: SkyConditionId;
  /** Card-sized scene: fill the parent box, shorten particle travel. */
  compact?: boolean;
}

export function WeatherEffects({
  condition,
  compact = false,
}: WeatherEffectsProps) {
  const reducedMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const fx = SKY_EFFECTS[condition];
  const night = isNightCondition(condition);
  const clock = useSharedValue(0);
  const glide = useSharedValue(0);
  const travelBase = compact ? 210 : height + 80;
  const travel = useSharedValue(travelBase);

  useEffect(() => {
    travel.value = travelBase;
  }, [travel, travelBase]);

  useEffect(() => {
    if (reducedMotion) {
      clock.value = 0;
      glide.value = 0.35;
      return;
    }
    clock.value = withRepeat(
      withTiming(1, { duration: 3200, easing: Easing.linear }),
      -1,
      false,
    );
    glide.value = withRepeat(
      withTiming(1, { duration: 18000, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [clock, glide, reducedMotion]);

  if (reducedMotion) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      style={
        compact
          ? { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }
          : { position: 'absolute', top: 0, right: 0, left: 0, height }
      }
    >
      {fx.stars > 0 ? <StarField clock={clock} count={fx.stars} /> : null}
      {fx.spiral ? <SpiralBands glide={glide} compact={compact} /> : null}
      {fx.clouds > 0 ? (
        <CloudBank
          glide={glide}
          night={night}
          density={fx.clouds}
          compact={compact}
        />
      ) : null}
      {fx.funnel ? <Funnel clock={clock} /> : null}
      {fx.smoke ? <SmokePlumes clock={clock} /> : null}
      {fx.rainCount > 0
        ? INDEXES.slice(0, fx.rainCount).map(index => (
            <Drop
              key={`rain-${index}`}
              index={index}
              total={fx.rainCount}
              clock={clock}
              travel={travel}
              bursts={fx.bursts}
            />
          ))
        : null}
      {fx.snowCount > 0
        ? INDEXES.slice(0, fx.snowCount).map(index => (
            <Flake
              key={`snow-${index}`}
              index={index}
              clock={clock}
              travel={travel}
              bursts={fx.bursts}
            />
          ))
        : null}
      {fx.hailCount > 0
        ? INDEXES.slice(0, fx.hailCount).map(index => (
            <Pellet
              key={`hail-${index}`}
              index={index}
              clock={clock}
              travel={travel}
            />
          ))
        : null}
      {fx.storm ? (
        <>
          <Bolt clock={clock} left="18%" shift={0} />
          <Bolt clock={clock} left="62%" shift={0.45} />
          <Flash clock={clock} />
        </>
      ) : null}
      {fx.wind
        ? INDEXES.slice(0, 8).map(index => (
            <Gust key={`wind-${index}`} index={index} clock={clock} />
          ))
        : null}
      {fx.dustCount > 0
        ? INDEXES.slice(0, fx.dustCount).map(index => (
            <DustStreak key={`dust-${index}`} index={index} clock={clock} />
          ))
        : null}
      {fx.fog > 0 ? <FogSheets glide={glide} density={fx.fog} /> : null}
      {fx.flood ? <FloodWater clock={clock} /> : null}
      {fx.shimmer
        ? INDEXES.slice(0, 5).map(index => (
            <ShimmerLine key={`shimmer-${index}`} index={index} clock={clock} />
          ))
        : null}
      {fx.motes
        ? INDEXES.slice(0, 10).map(index => (
            <Mote key={`mote-${index}`} index={index} clock={clock} />
          ))
        : null}
    </View>
  );
}

function StarField({
  clock,
  count,
}: {
  clock: SharedValue<number>;
  count: number;
}) {
  const stars = useMemo(
    () =>
      INDEXES.slice(0, count).map(index => ({
        index,
        left: ((index * 53 + 7) % 97) + 1,
        top: ((index * 29 + 11) % 52) + 2,
        size: 2 + (index % 3),
        phase: (index % 7) / 7,
      })),
    [count],
  );

  return (
    <>
      {stars.map(star => (
        <Star
          key={star.index}
          clock={clock}
          left={star.left}
          top={star.top}
          size={star.size}
          phase={star.phase}
        />
      ))}
    </>
  );
}

function Star({
  clock,
  left,
  top,
  size,
  phase,
}: {
  clock: SharedValue<number>;
  left: number;
  top: number;
  size: number;
  phase: number;
}) {
  const style = useAnimatedStyle(() => {
    const twinkle =
      0.35 +
      Math.abs(Math.sin((clock.value * 0.6 + phase) * Math.PI * 2)) * 0.65;
    return { opacity: twinkle };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: `${left}%`,
          top: `${top}%`,
          width: size,
          height: size,
          borderRadius: size,
          backgroundColor: '#EAF0FF',
        },
        style,
      ]}
    />
  );
}

function CloudBank({
  glide,
  night,
  density,
  compact = false,
}: {
  glide: SharedValue<number>;
  night: boolean;
  density: number;
  compact?: boolean;
}) {
  const far = useAnimatedStyle(() => ({
    transform: [{ translateX: -30 + glide.value * 80 }],
  }));
  const near = useAnimatedStyle(() => ({
    transform: [{ translateX: 40 - glide.value * 90 }],
  }));
  const puffColor = (opacity: number): string =>
    night ? `rgba(88,108,142,${opacity})` : `rgba(255,255,255,${opacity})`;
  const puff = (top: number, width: number, opacity: number): ViewStyle => ({
    position: 'absolute',
    top,
    left: 0,
    width,
    height: width * 0.42,
    borderRadius: width,
    backgroundColor: puffColor(opacity),
  });

  return (
    <>
      <Animated.View
        style={[puff(compact ? 4 : 24, compact ? 88 : 170, 0.5 * density), far]}
      />
      <Animated.View
        style={[
          puff(compact ? 26 : 78, compact ? 108 : 220, 0.38 * density),
          near,
        ]}
      />
      {density > 0.7 ? (
        <Animated.View
          style={[
            puff(compact ? 48 : 140, compact ? 82 : 170, 0.34 * density),
            far,
          ]}
        />
      ) : null}
    </>
  );
}

function Drop({
  index,
  total,
  clock,
  travel,
  bursts,
}: {
  index: number;
  total: number;
  clock: SharedValue<number>;
  travel: SharedValue<number>;
  bursts: boolean;
}) {
  const style = useAnimatedStyle(() => {
    const progress = (clock.value + index / total) % 1;
    const burstFactor = bursts ? (clock.value % 1 < 0.55 ? 1 : 0.12) : 1;
    return {
      opacity: (0.35 + (index % 4) * 0.14) * burstFactor,
      transform: [
        { translateY: -40 + progress * travel.value },
        { translateX: progress * 22 },
        { rotate: '16deg' },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          left: `${(index * 29) % 96}%`,
          width: 2,
          height: 16 + (index % 5) * 8,
          borderRadius: 2,
          backgroundColor: 'rgba(226,240,250,0.9)',
        },
        style,
      ]}
    />
  );
}

function Flake({
  index,
  clock,
  travel,
  bursts,
}: {
  index: number;
  clock: SharedValue<number>;
  travel: SharedValue<number>;
  bursts: boolean;
}) {
  const size = 4 + (index % 4) * 2;
  const style = useAnimatedStyle(() => {
    const progress = (clock.value * 0.55 + index / 22) % 1;
    const burstFactor = bursts ? (clock.value % 1 < 0.55 ? 1 : 0.12) : 1;
    return {
      opacity: 0.7 * burstFactor,
      transform: [
        { translateY: -20 + progress * travel.value },
        { translateX: Math.sin((clock.value + index) * Math.PI * 2) * 16 },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          left: `${(index * 23) % 94}%`,
          width: size,
          height: size,
          borderRadius: size,
          backgroundColor: '#FFFFFF',
        },
        style,
      ]}
    />
  );
}

function Pellet({
  index,
  clock,
  travel,
}: {
  index: number;
  clock: SharedValue<number>;
  travel: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const progress = (clock.value * 1.4 + index / 18) % 1;
    return {
      opacity: 0.9,
      transform: [{ translateY: -20 + progress * travel.value }],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          left: `${(index * 31) % 94}%`,
          width: 5,
          height: 8,
          borderRadius: 2,
          backgroundColor: '#F4F7FB',
        },
        style,
      ]}
    />
  );
}

function Bolt({
  clock,
  left,
  shift,
}: {
  clock: SharedValue<number>;
  left: string;
  shift: number;
}) {
  const style = useAnimatedStyle(() => {
    const progress = (clock.value + shift) % 1;
    const flash = progress < 0.07 ? 1 - progress / 0.07 : 0;
    return { opacity: flash };
  });

  return (
    <Animated.View
      style={[
        { position: 'absolute', top: 12, left, width: 90, height: 180 },
        style,
      ]}
    >
      <Svg width="90" height="180" viewBox="0 0 90 180">
        <Path d="M52 0 L28 78 H46 L22 180 L70 86 H48 L74 0 Z" fill="#FFF4C2" />
      </Svg>
    </Animated.View>
  );
}

function Flash({ clock }: { clock: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const flash = clock.value < 0.07 ? 0.28 * (1 - clock.value / 0.07) : 0;
    return { opacity: flash };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          backgroundColor: '#F4F1FF',
        },
        style,
      ]}
    />
  );
}

function Gust({ index, clock }: { index: number; clock: SharedValue<number> }) {
  const { width } = useWindowDimensions();
  const style = useAnimatedStyle(() => {
    const progress = (clock.value + index / 8) % 1;
    return {
      opacity: 0.35 + (index % 3) * 0.15,
      transform: [{ translateX: -80 + progress * (width + 120) }],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 40 + index * 48,
          left: 0,
          width: 46 + (index % 3) * 18,
          height: 2,
          borderRadius: 2,
          backgroundColor: 'rgba(255,255,255,0.75)',
        },
        style,
      ]}
    />
  );
}

function FogSheets({
  glide,
  density,
}: {
  glide: SharedValue<number>;
  density: number;
}) {
  const drift = useAnimatedStyle(() => ({
    transform: [{ translateX: -16 + glide.value * 32 }],
  }));

  return (
    <>
      {[28, 120, 220].map(top => (
        <Animated.View
          key={top}
          style={[
            {
              position: 'absolute',
              top,
              left: -30,
              right: -30,
              height: 54,
              borderRadius: 28,
              backgroundColor: `rgba(255,255,255,${0.42 * density})`,
            },
            drift,
          ]}
        />
      ))}
    </>
  );
}

function DustStreak({
  index,
  clock,
}: {
  index: number;
  clock: SharedValue<number>;
}) {
  const { width } = useWindowDimensions();
  const style = useAnimatedStyle(() => {
    const progress = (clock.value * 2.2 + index / 9) % 1;
    return {
      opacity: 0.3 + (index % 4) * 0.12,
      transform: [{ translateX: -90 + progress * (width + 160) }],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 30 + ((index * 37) % 320),
          left: 0,
          width: 34 + (index % 4) * 16,
          height: 3 + (index % 3),
          borderRadius: 2,
          backgroundColor: 'rgba(222,184,120,0.85)',
        },
        style,
      ]}
    />
  );
}

function SmokePlumes({ clock }: { clock: SharedValue<number> }) {
  return (
    <>
      {INDEXES.slice(0, 5).map(index => (
        <SmokePlume key={`smoke-${index}`} index={index} clock={clock} />
      ))}
    </>
  );
}

function SmokePlume({
  index,
  clock,
}: {
  index: number;
  clock: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const progress = (clock.value * 0.45 + index / 5) % 1;
    return {
      opacity: (1 - progress) * 0.4,
      transform: [
        { translateY: 320 - progress * 260 },
        { translateX: Math.sin((clock.value + index) * Math.PI * 2) * 14 },
        { scale: 0.7 + progress * 1.1 },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          left: `${12 + ((index * 19) % 68)}%`,
          width: 90,
          height: 90,
          borderRadius: 45,
          backgroundColor: 'rgba(62,60,66,0.85)',
        },
        style,
      ]}
    />
  );
}

/** A stylized descending funnel with debris orbiting its base. */
function Funnel({ clock }: { clock: SharedValue<number> }) {
  const orbit = useAnimatedStyle(() => ({
    transform: [{ rotate: `${clock.value * 360}deg` }],
  }));
  const widths = [170, 138, 108, 80, 56, 36];

  return (
    <View style={{ position: 'absolute', top: 70, left: '52%' }}>
      <View style={{ alignItems: 'center' }}>
        {widths.map((width, step) => (
          <View
            key={width}
            style={{
              width,
              height: 30,
              borderRadius: 15,
              marginTop: step === 0 ? 0 : -10,
              backgroundColor: `rgba(74,78,92,${0.34 - step * 0.015})`,
            }}
          />
        ))}
      </View>
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 118,
            left: -72,
            width: 180,
            height: 110,
          },
          orbit,
        ]}
      >
        {INDEXES.slice(0, 6).map(index => (
          <View
            key={index}
            style={{
              position: 'absolute',
              left:
                84 +
                Math.cos((index / 6) * Math.PI * 2) * (48 + (index % 3) * 12),
              top: 48 + Math.sin((index / 6) * Math.PI * 2) * 30,
              width: 5,
              height: 5,
              borderRadius: 3,
              backgroundColor: 'rgba(150,142,128,0.9)',
            }}
          />
        ))}
      </Animated.View>
    </View>
  );
}

/** Slowly turning spiral bands for tropical systems, swaying with the glide. */
function SpiralBands({
  glide,
  compact = false,
}: {
  glide: SharedValue<number>;
  compact?: boolean;
}) {
  const spin = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${glide.value * 130}deg` },
      { scale: compact ? 0.45 : 1 },
    ],
  }));
  const arcs = [
    { r: 52, from: 200, to: 340 },
    { r: 88, from: 30, to: 190 },
    { r: 126, from: 250, to: 420 },
  ];

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: compact ? -20 : 56,
          left: compact ? '10%' : '30%',
          width: 280,
          height: 280,
        },
        spin,
      ]}
    >
      <Svg width="280" height="280" viewBox="0 0 280 280">
        {arcs.map(arc => {
          const a0 = (arc.from * Math.PI) / 180;
          const a1 = (arc.to * Math.PI) / 180;
          const x0 = 140 + Math.cos(a0) * arc.r;
          const y0 = 140 + Math.sin(a0) * arc.r;
          const x1 = 140 + Math.cos(a1) * arc.r;
          const y1 = 140 + Math.sin(a1) * arc.r;
          return (
            <Path
              key={arc.r}
              d={`M ${x0} ${y0} A ${arc.r} ${arc.r} 0 0 1 ${x1} ${y1}`}
              stroke="rgba(240,246,252,0.5)"
              strokeWidth={arc.r / 4}
              strokeLinecap="round"
              fill="none"
            />
          );
        })}
      </Svg>
    </Animated.View>
  );
}

function FloodWater({ clock }: { clock: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    height: 96 + Math.sin(clock.value * Math.PI * 2) * 16,
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(46,110,160,0.5)',
        },
        style,
      ]}
    >
      <View
        style={{
          height: 10,
          backgroundColor: 'rgba(170,216,245,0.55)',
        }}
      />
    </Animated.View>
  );
}

function ShimmerLine({
  index,
  clock,
}: {
  index: number;
  clock: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    opacity:
      0.12 +
      Math.abs(Math.sin((clock.value * 1.4 + index / 3) * Math.PI * 2)) * 0.3,
    transform: [
      { translateY: Math.sin((clock.value * 2 + index) * Math.PI * 2) * 8 },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 180 + (index % 3) * 60,
          left: `${14 + ((index * 23) % 72)}%`,
          width: 60,
          height: 110,
        },
        style,
      ]}
    >
      <Svg width="60" height="110" viewBox="0 0 60 110">
        <Path
          d="M10 110 Q 22 82 12 55 T 18 0"
          stroke="rgba(255,250,230,0.8)"
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </Animated.View>
  );
}

function Mote({ index, clock }: { index: number; clock: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity:
      0.25 + Math.abs(Math.sin((clock.value + index / 5) * Math.PI * 2)) * 0.6,
    transform: [
      { translateY: Math.sin((clock.value + index) * Math.PI * 2) * 10 },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 50 + (index % 5) * 36,
          left: `${8 + ((index * 17) % 80)}%`,
          width: 4,
          height: 4,
          borderRadius: 2,
          backgroundColor: '#FFE08A',
        },
        style,
      ]}
    />
  );
}
