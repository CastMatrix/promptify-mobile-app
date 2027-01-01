import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { TriviaCategory, TriviaMode } from '../model/trivia';

export type TriviaMarkName =
  | TriviaCategory
  | TriviaMode
  | 'letter'
  | 'heart'
  | 'hearts'
  | 'together'
  | 'trophy';

const HEART =
  'M24 39.2c-7.8-5.2-12.2-10.2-12.2-15.6 0-4.2 3.3-7.4 7.3-7.4 2.3 0 4 1.2 4.9 3.1.9-1.9 2.6-3.1 4.9-3.1 4 0 7.3 3.2 7.3 7.4 0 5.4-4.4 10.4-12.2 15.6Z';

const LOOK: Record<
  TriviaMarkName,
  { wash: string; washDark: string; ink: string }
> = {
  aboutMe: { wash: '#F4ECFF', washDark: '#32284C', ink: '#6B4BB5' },
  ourStory: { wash: '#FFE8F1', washDark: '#4A2C3A', ink: '#C45B7A' },
  memories: { wash: '#FFF4D4', washDark: '#433820', ink: '#B8860B' },
  thisOrThat: { wash: '#E6F5FF', washDark: '#243646', ink: '#3A8FBF' },
  love: { wash: '#FFE4EC', washDark: '#4A2834', ink: '#D4537A' },
  funny: { wash: '#FFF0D8', washDark: '#433820', ink: '#C4841A' },
  future: { wash: '#E8F7EF', washDark: '#24382E', ink: '#3A9A72' },
  daily: { wash: '#F3ECFF', washDark: '#32284C', ink: '#8E54F8' },
  battle: { wash: '#FFE8F1', washDark: '#4A2C3A', ink: '#D4537A' },
  memory: { wash: '#E8F7EF', washDark: '#24382E', ink: '#3A9A72' },
  category: { wash: '#F4ECFF', washDark: '#32284C', ink: '#8E54F8' },
  letter: { wash: '#FFE8F1', washDark: '#4A2C3A', ink: '#C45B7A' },
  heart: { wash: '#FFE4EC', washDark: '#4A2834', ink: '#E14E6B' },
  hearts: { wash: '#FFE8F1', washDark: '#4A2C3A', ink: '#E14E6B' },
  together: { wash: '#F4ECFF', washDark: '#32284C', ink: '#8E54F8' },
  trophy: { wash: '#FFF4D4', washDark: '#433820', ink: '#C8961A' },
};

function Glyph({ name, ink }: { name: TriviaMarkName; ink: string }) {
  if (name === 'aboutMe') {
    return (
      <>
        <Circle
          cx="24"
          cy="20"
          r="8"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
        />
        <Path
          d="M14 36c1.6-6 5.2-9 10-9s8.4 3 10 9"
          stroke={ink}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
      </>
    );
  }
  if (name === 'ourStory' || name === 'letter') {
    return (
      <>
        <Rect
          x="11"
          y="15"
          width="26"
          height="18"
          rx="3"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
        />
        <Path
          d="M12.5 17.5 24 26l11.5-8.5"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
          strokeLinejoin="round"
        />
      </>
    );
  }
  if (name === 'memories') {
    return (
      <>
        <Rect
          x="10"
          y="16"
          width="28"
          height="18"
          rx="4"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
        />
        <Circle
          cx="24"
          cy="25"
          r="5"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
        />
        <Path
          d="M16 16.5 18.5 13h11L32 16.5"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
          strokeLinejoin="round"
        />
      </>
    );
  }
  if (name === 'thisOrThat') {
    return (
      <>
        <Circle
          cx="18"
          cy="24"
          r="7"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
        />
        <Circle
          cx="30"
          cy="24"
          r="7"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
        />
      </>
    );
  }
  if (name === 'love' || name === 'heart') {
    return <Path d={HEART} fill={ink} />;
  }
  if (name === 'funny') {
    return (
      <>
        <Circle
          cx="24"
          cy="24"
          r="11"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
        />
        <Circle cx="20" cy="22" r="1.4" fill={ink} />
        <Circle cx="28" cy="22" r="1.4" fill={ink} />
        <Path
          d="M19 28c1.6 2.4 8.4 2.4 10 0"
          stroke={ink}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
      </>
    );
  }
  if (name === 'future') {
    return (
      <Path
        d="M12 27.5 34 16l-4.2 16.5-6.2-3.2-3.4 5.2-1.4-6.2Z"
        stroke={ink}
        strokeWidth="2.2"
        strokeLinejoin="round"
        fill="none"
      />
    );
  }
  if (name === 'daily' || name === 'hearts') {
    return (
      <>
        <Path d={HEART} fill={ink} transform="translate(-5 1) scale(0.78)" />
        <Path
          d={HEART}
          fill={ink}
          opacity={0.7}
          transform="translate(8 3) scale(0.72)"
        />
      </>
    );
  }
  if (name === 'battle') {
    return (
      <>
        <Path d={HEART} fill={ink} transform="translate(-7 2) scale(0.62)" />
        <Path
          d={HEART}
          fill={ink}
          opacity={0.72}
          transform="translate(12 2) scale(0.62)"
        />
      </>
    );
  }
  if (name === 'memory') {
    return (
      <>
        <Path
          d="M14 34V18l10-5 10 5v16"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
          strokeLinejoin="round"
        />
        <Path d="M20 34v-8h8v8" stroke={ink} strokeWidth="2.2" fill="none" />
      </>
    );
  }
  if (name === 'together') {
    return (
      <>
        <Circle
          cx="18"
          cy="20"
          r="4.5"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
        />
        <Circle
          cx="30"
          cy="20"
          r="4.5"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
        />
        <Path
          d="M11 35c1.2-5 3.8-7.5 7-7.5s5.8 2.5 7 7.5"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
        />
        <Path
          d="M23 35c1.2-5 3.8-7.5 7-7.5s5.8 2.5 7 7.5"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
        />
      </>
    );
  }
  return (
    <>
      <Path
        d="M17 16h14v8c0 5-3 8-7 8s-7-3-7-8v-8Z"
        stroke={ink}
        strokeWidth="2.2"
        fill="none"
      />
      <Path
        d="M17 18h-4c0 5 2 7 4 7M31 18h4c0 5-2 7-4 7"
        stroke={ink}
        strokeWidth="2.2"
        fill="none"
      />
      <Path
        d="M24 32v4M19 38h10"
        stroke={ink}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </>
  );
}

export function TriviaMark({
  name,
  size = 48,
  dark = false,
}: {
  name: TriviaMarkName;
  size?: number;
  dark?: boolean;
}) {
  const look = LOOK[name];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: dark ? look.washDark : look.wash,
      }}
    >
      <Svg width={size * 0.72} height={size * 0.72} viewBox="0 0 48 48">
        <Glyph name={name} ink={dark ? '#F7F1EA' : look.ink} />
      </Svg>
    </View>
  );
}

export function TriviaHeart({
  size = 28,
  color = '#E14E6B',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path d={HEART} fill={color} />
    </Svg>
  );
}

export function TriviaHeartPulse({ size = 28 }: { size?: number }) {
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!reducedMotion) {
      scale.value = withRepeat(
        withSequence(
          withTiming(1.16, { duration: 180 }),
          withTiming(1, { duration: 200 }),
          withTiming(1.1, { duration: 160 }),
          withTiming(1, { duration: 1100 }),
        ),
        -1,
      );
    }
    return () => cancelAnimation(scale);
  }, [reducedMotion, scale]);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <Animated.View style={animated}>
      <TriviaHeart size={size} />
    </Animated.View>
  );
}
