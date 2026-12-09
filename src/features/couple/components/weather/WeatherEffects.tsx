import { useEffect } from 'react';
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
import { skyById, type GoogleWeatherId } from '../../model/googleWeather';

const INDEXES = Array.from({ length: 36 }, (_, index) => index);

interface WeatherEffectsProps {
  condition: GoogleWeatherId;
}

export function WeatherEffects({ condition }: WeatherEffectsProps) {
  const reducedMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const sky = skyById(condition);
  const clock = useSharedValue(0);
  const glide = useSharedValue(0);
  const travel = useSharedValue(height + 80);

  useEffect(() => {
    travel.value = height + 80;
  }, [height, travel]);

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

  const rainCount = sky.strength === 1 ? 16 : sky.strength === 2 ? 26 : 34;
  const showSun = sky.effect === 'sun';
  const showClouds =
    sky.effect === 'cloud' ||
    sky.effect === 'rain' ||
    sky.effect === 'storm' ||
    sky.id === 'MOSTLY_CLEAR';

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
    >
      {showSun ? <SunDisc /> : null}
      {showClouds ? <CloudBank glide={glide} strength={sky.strength} /> : null}
      {sky.effect === 'rain' || sky.effect === 'storm'
        ? INDEXES.slice(0, rainCount).map(index => (
            <Drop
              key={`rain-${index}`}
              index={index}
              total={rainCount}
              clock={clock}
              travel={travel}
            />
          ))
        : null}
      {sky.effect === 'snow'
        ? INDEXES.slice(0, 22).map(index => (
            <Flake
              key={`snow-${index}`}
              index={index}
              clock={clock}
              travel={travel}
            />
          ))
        : null}
      {sky.effect === 'hail'
        ? INDEXES.slice(0, 18).map(index => (
            <Pellet
              key={`hail-${index}`}
              index={index}
              clock={clock}
              travel={travel}
            />
          ))
        : null}
      {sky.effect === 'storm' ? (
        <>
          <Bolt clock={clock} left="18%" shift={0} />
          <Bolt clock={clock} left="62%" shift={0.45} />
          <Flash clock={clock} />
        </>
      ) : null}
      {sky.effect === 'wind'
        ? INDEXES.slice(0, 8).map(index => (
            <Gust key={`wind-${index}`} index={index} clock={clock} />
          ))
        : null}
      {sky.effect === 'fog' ? <FogSheets glide={glide} /> : null}
      {showSun || sky.effect === 'wind'
        ? INDEXES.slice(0, 10).map(index => (
            <Mote key={`mote-${index}`} index={index} clock={clock} />
          ))
        : null}
    </View>
  );
}

function SunDisc() {
  const spin = useSharedValue(0);

  useEffect(() => {
    spin.value = withRepeat(
      withTiming(1, { duration: 28000, easing: Easing.linear }),
      -1,
      false,
    );
  }, [spin]);

  const rays = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360}deg` }],
  }));

  return (
    <View
      style={{
        position: 'absolute',
        top: 28,
        right: 36,
        width: 120,
        height: 120,
      }}
    >
      <Animated.View
        style={[
          { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
          rays,
        ]}
      >
        {INDEXES.slice(0, 8).map(index => (
          <View
            key={index}
            style={{
              position: 'absolute',
              left: 58,
              top: 49,
              width: 4,
              height: 22,
              borderRadius: 2,
              backgroundColor: 'rgba(255,224,138,0.9)',
              transform: [{ rotate: `${index * 45}deg` }],
            }}
          />
        ))}
      </Animated.View>
      <View
        style={{
          position: 'absolute',
          top: 28,
          left: 28,
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: '#FFE08A',
        }}
      />
    </View>
  );
}

function CloudBank({
  glide,
  strength,
}: {
  glide: SharedValue<number>;
  strength: number;
}) {
  const far = useAnimatedStyle(() => ({
    transform: [{ translateX: -30 + glide.value * 80 }],
  }));
  const near = useAnimatedStyle(() => ({
    transform: [{ translateX: 40 - glide.value * 90 }],
  }));
  const puff = (top: number, width: number, opacity: number): ViewStyle => ({
    position: 'absolute',
    top,
    left: 0,
    width,
    height: width * 0.42,
    borderRadius: width,
    backgroundColor: `rgba(255,255,255,${opacity})`,
  });

  return (
    <>
      <Animated.View style={[puff(24, 170, 0.45), far]} />
      <Animated.View style={[puff(78, 220, 0.32), near]} />
      {strength > 1 ? (
        <Animated.View style={[puff(140, 150, 0.28), far]} />
      ) : null}
    </>
  );
}

function Drop({
  index,
  total,
  clock,
  travel,
}: {
  index: number;
  total: number;
  clock: SharedValue<number>;
  travel: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const progress = (clock.value + index / total) % 1;
    return {
      opacity: 0.35 + (index % 4) * 0.14,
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
}: {
  index: number;
  clock: SharedValue<number>;
  travel: SharedValue<number>;
}) {
  const size = 4 + (index % 4) * 2;
  const style = useAnimatedStyle(() => {
    const progress = (clock.value * 0.55 + index / 22) % 1;
    return {
      opacity: 0.7,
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

function FogSheets({ glide }: { glide: SharedValue<number> }) {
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
              backgroundColor: 'rgba(255,255,255,0.38)',
            },
            drift,
          ]}
        />
      ))}
    </>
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
