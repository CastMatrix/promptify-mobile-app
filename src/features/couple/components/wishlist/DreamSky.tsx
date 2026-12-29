import { useEffect, type ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  cancelAnimation,
  Easing,
  FadeInUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { wishDaysUntil, type WishView } from '../../model/wishlist';
import { HAND_BOLD } from '../moments/momentUi';
import { PressScale } from '../moments/motion';
import { CATEGORY_TINT } from './wishlistUi';

export const MAX_LANTERNS = 5;

const LANTERN_WIDTH = 76;
const LANTERN_HEIGHT = 88;
const ROW_HEIGHT = 142;
const HILL_HEIGHT = 130;

/** Where lanterns hang: x is a share of the width, y is points into the sky. */
const SLOTS: Record<number, readonly { x: number; y: number }[]> = {
  1: [{ x: 0.5, y: 14 }],
  2: [
    { x: 0.29, y: 26 },
    { x: 0.71, y: 0 },
  ],
  3: [
    { x: 0.19, y: 26 },
    { x: 0.5, y: 0 },
    { x: 0.81, y: 30 },
  ],
  4: [
    { x: 0.28, y: 0 },
    { x: 0.72, y: 14 },
    { x: 0.24, y: ROW_HEIGHT },
    { x: 0.7, y: ROW_HEIGHT + 14 },
  ],
  5: [
    { x: 0.19, y: 18 },
    { x: 0.5, y: 0 },
    { x: 0.81, y: 22 },
    { x: 0.33, y: ROW_HEIGHT + 12 },
    { x: 0.68, y: ROW_HEIGHT + 16 },
  ],
};

const STARS = [
  { x: 6, y: 30, size: 3 },
  { x: 16, y: 11, size: 2 },
  { x: 30, y: 22, size: 2 },
  { x: 41, y: 7, size: 3 },
  { x: 55, y: 17, size: 2 },
  { x: 66, y: 9, size: 2 },
  { x: 93, y: 27, size: 3 },
  { x: 8, y: 52, size: 2 },
  { x: 37, y: 44, size: 2 },
  { x: 62, y: 40, size: 3 },
  { x: 95, y: 50, size: 2 },
  { x: 49, y: 61, size: 2 },
] as const;

/**
 * The night sky at the top of the dreams screen. Each dream floats in it as a
 * paper lantern that opens the dream when tapped.
 */
export function DreamSky({
  wishes,
  topInset,
  header,
  onOpen,
  onPlant,
}: {
  wishes: WishView[];
  topInset: number;
  header: ReactNode;
  onOpen: (wishId: string) => void;
  onPlant?: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const shown = wishes.slice(0, MAX_LANTERNS);
  const slots = SLOTS[Math.max(1, shown.length)] ?? [];
  const rows = shown.length > 3 ? 2 : 1;
  const slotWidth = shown.length > 2 ? 116 : 150;

  return (
    <View style={{ paddingTop: topInset, overflow: 'hidden' }}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {/* Keyed so the gradient is drawn again when the sky grows. */}
        <Svg key={rows} width="100%" height="100%">
          <Defs>
            <LinearGradient id="dreamNight" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#1C1747" />
              <Stop offset="0.45" stopColor="#4A3388" />
              <Stop offset="0.75" stopColor="#9A66BC" />
              <Stop offset="1" stopColor="#F3A9A6" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#dreamNight)" />
        </Svg>
        {STARS.map((star, index) => (
          <TwinklingStar key={`${star.x}-${star.y}`} {...star} index={index} />
        ))}
        <View style={{ position: 'absolute', right: 14, top: topInset + 62 }}>
          <Moon />
        </View>
        <Hills ground={theme.colors.background} />
      </View>

      {header}

      <View
        style={{
          height: rows * ROW_HEIGHT + 34,
          marginTop: theme.spacing.lg,
          marginBottom: HILL_HEIGHT - 24,
        }}
      >
        {shown.map((wish, index) => {
          const slot = slots[index];
          return slot ? (
            <Lantern
              key={wish.id}
              x={slot.x}
              y={slot.y}
              index={index}
              width={slotWidth}
              lines={rows === 1 ? 2 : 1}
              label={wish.title}
              caption={lanternCaption(wish, t)}
              emoji={
                wish.status === 'completed'
                  ? '🌟'
                  : CATEGORY_TINT[wish.category].emoji
              }
              imageUrl={wish.coverUrl}
              onPress={() => onOpen(wish.id)}
            />
          ) : null;
        })}
        {shown.length === 0 && onPlant ? (
          <Lantern
            x={0.5}
            y={14}
            index={0}
            width={slotWidth}
            lines={2}
            label={t('wishlist.sky.first')}
            caption={t('wishlist.sky.firstHint')}
            emoji="💭"
            imageUrl={null}
            onPress={onPlant}
          />
        ) : null}
      </View>
    </View>
  );
}

function lanternCaption(
  wish: WishView,
  t: ReturnType<typeof useTranslation>['t'],
): string {
  if (wish.status !== 'completed' && wish.targetDate) {
    const days = wishDaysUntil(wish.targetDate, new Date());
    if (days === 0) {
      return t('wishlist.countdownToday');
    }
    if (days !== null && days > 0) {
      return t('wishlist.countdown', { count: days });
    }
  }
  return t(`wishlist.statuses.${wish.status}`);
}

function Lantern({
  x,
  y,
  index,
  width,
  lines,
  label,
  caption,
  emoji,
  imageUrl,
  onPress,
}: {
  x: number;
  y: number;
  index: number;
  width: number;
  lines: number;
  label: string;
  caption: string;
  emoji: string;
  imageUrl: string | null;
  onPress: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const drift = useSharedValue(0);

  useEffect(() => {
    if (!reducedMotion) {
      drift.value = withDelay(
        index * 350,
        withRepeat(
          withTiming(1, {
            duration: 2600 + index * 280,
            easing: Easing.inOut(Easing.sin),
          }),
          -1,
          true,
        ),
      );
    }
    return () => cancelAnimation(drift);
  }, [drift, index, reducedMotion]);

  const floating = useAnimatedStyle(() => ({
    transform: [
      { translateY: -9 * drift.value },
      { rotate: `${-2 + 4 * drift.value}deg` },
    ],
  }));

  return (
    <Animated.View
      entering={
        reducedMotion ? undefined : FadeInUp.delay(index * 110).duration(600)
      }
      style={{
        position: 'absolute',
        left: `${x * 100}%`,
        top: y,
        width,
        marginLeft: -width / 2,
      }}
    >
      <PressScale
        accessibilityLabel={`${label}, ${caption}`}
        onPress={onPress}
        style={{ alignItems: 'center' }}
      >
        <Animated.View style={floating}>
          <View
            style={{
              width: LANTERN_WIDTH,
              height: LANTERN_HEIGHT,
              alignItems: 'center',
            }}
          >
            <View
              pointerEvents="none"
              style={{ position: 'absolute', left: -32, top: -26 }}
            >
              <Svg width={140} height={140} viewBox="0 0 140 140">
                <Defs>
                  <RadialGradient id="lanternGlow" cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor="#FFC76B" stopOpacity={0.75} />
                    <Stop offset="1" stopColor="#FFC76B" stopOpacity={0} />
                  </RadialGradient>
                  <LinearGradient id="lanternPaper" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#FFD9A0" />
                    <Stop offset="0.6" stopColor="#FFB667" />
                    <Stop offset="1" stopColor="#FF8F54" />
                  </LinearGradient>
                </Defs>
                <Circle cx="70" cy="70" r="70" fill="url(#lanternGlow)" />
                <Path
                  d="M46 32 Q70 20 94 32 Q110 58 98 98 Q70 106 42 98 Q30 58 46 32 Z"
                  fill="url(#lanternPaper)"
                />
                <Path
                  d="M58 28 Q46 62 56 101 M82 28 Q94 62 84 101"
                  stroke="#FFF1D6"
                  strokeOpacity={0.55}
                  strokeWidth={1.5}
                  fill="none"
                />
                <Ellipse cx="70" cy="100" rx="27" ry="5" fill="#B8542F" />
                <Ellipse cx="70" cy="99" rx="14" ry="3" fill="#FFF3B8" />
              </Svg>
            </View>
            <View
              style={{
                marginTop: 13,
                width: 48,
                height: 48,
                borderRadius: 24,
                overflow: 'hidden',
                borderWidth: 2,
                borderColor: '#FFF6E4',
                backgroundColor: 'rgba(255,248,232,0.85)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {imageUrl ? (
                <Image
                  source={{ uri: imageUrl }}
                  resizeMode="cover"
                  style={{ width: '100%', height: '100%' }}
                />
              ) : (
                <AppText style={{ fontSize: 22, lineHeight: 28 }}>
                  {emoji}
                </AppText>
              )}
            </View>
          </View>
        </Animated.View>
        <AppText
          align="center"
          color="#FFFFFF"
          numberOfLines={lines}
          style={{
            fontFamily: HAND_BOLD,
            fontWeight: 'normal',
            fontSize: 21,
            lineHeight: 25,
          }}
        >
          {label}
        </AppText>
        <AppText
          variant="caption"
          align="center"
          color="#FFE9C9"
          numberOfLines={1}
        >
          {caption}
        </AppText>
      </PressScale>
    </Animated.View>
  );
}

function TwinklingStar({
  x,
  y,
  size,
  index,
}: {
  x: number;
  y: number;
  size: number;
  index: number;
}) {
  const reducedMotion = useReducedMotion();
  const glow = useSharedValue(0.85);
  useEffect(() => {
    if (!reducedMotion) {
      glow.value = withDelay(
        index * 260,
        withRepeat(
          withSequence(
            withTiming(0.25, { duration: 1300 }),
            withTiming(0.95, { duration: 1300 }),
          ),
          -1,
        ),
      );
    }
    return () => cancelAnimation(glow);
  }, [glow, index, reducedMotion]);
  const animated = useAnimatedStyle(() => ({ opacity: glow.value }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: `${x}%`,
          top: `${y}%`,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#FFFFFF',
        },
        animated,
      ]}
    />
  );
}

export function Moon({ size = 92 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFF3C9" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#FFF3C9" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx="50" cy="50" r="50" fill="url(#moonHalo)" />
      <Path d="M58 24 A28 28 0 1 0 76 62 A23 23 0 0 1 58 24 Z" fill="#FFF1C4" />
    </Svg>
  );
}

/** Layered hills with the two of you sitting on top, watching the lanterns. */
function Hills({ ground }: { ground: string }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: -1,
        height: HILL_HEIGHT,
      }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 130"
        preserveAspectRatio="none"
      >
        <Path
          d="M0 56 Q70 14 150 50 T300 34 T400 48 L400 130 L0 130 Z"
          fill="#7A4FA3"
          opacity={0.7}
        />
        <Path d="M0 92 Q200 24 400 86 L400 130 L0 130 Z" fill="#3B2868" />
        <Path
          d="M0 112 Q100 92 200 110 T400 106 L400 130 L0 130 Z"
          fill={ground}
        />
      </Svg>
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 68,
          alignItems: 'center',
        }}
      >
        <Svg width={58} height={44} viewBox="0 0 58 44">
          <Circle cx="22" cy="11" r="7" fill="#1D1440" />
          <Circle cx="34" cy="14" r="6.5" fill="#1D1440" />
          <Path d="M35 7 Q44 10 42 26 L36 24 Z" fill="#1D1440" />
          <Path
            d="M12 44 Q10 19 21 18 Q29 18 29 26 Q31 20 36 21 Q46 23 46 44 Z"
            fill="#1D1440"
          />
        </Svg>
      </View>
    </View>
  );
}
