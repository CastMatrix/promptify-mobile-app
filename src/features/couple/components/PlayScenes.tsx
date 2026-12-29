import { useEffect, type ReactNode } from 'react';
import { I18nManager, Image, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PressScale } from './moments/motion';

export interface PlaySceneItem {
  id: string;
  title: string;
  caption: string;
  image: ImageSourcePropType;
  tint: string;
  tintDark: string;
  onPress: () => void;
}

function usePlayInk() {
  const theme = useTheme();
  const dark = theme.mode === 'dark';
  return {
    dark,
    ink: dark ? '#FAF7F2' : '#2C2420',
    inkSoft: dark ? 'rgba(250,247,242,0.74)' : 'rgba(44,36,32,0.7)',
  };
}

function Art({ source, size }: { source: ImageSourcePropType; size: number }) {
  return (
    <Image
      source={source}
      resizeMode="contain"
      style={{ width: size, height: size }}
      accessibilityIgnoresInvertColors
    />
  );
}

/** Drifts its children up and down very slowly. */
function Drift({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const drift = useSharedValue(0);
  useEffect(() => {
    if (!reducedMotion) {
      drift.value = withRepeat(
        withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      );
    }
    return () => cancelAnimation(drift);
  }, [drift, reducedMotion]);
  const animated = useAnimatedStyle(() => ({
    transform: [
      { translateY: -7 * drift.value },
      { rotate: `${-1.5 * drift.value}deg` },
    ],
  }));
  return <Animated.View style={animated}>{children}</Animated.View>;
}

// ---------------------------------------------------------------------------
// Fun & Games: a swipeable row of posters whose art rises out of the top.

const POSTER_GAP = 14;
const POSTER_RISE = 44;

export function GameCarousel({
  items,
  viewportWidth,
}: {
  items: PlaySceneItem[];
  viewportWidth: number;
}) {
  const scrollX = useSharedValue(0);
  const posterWidth = Math.min(Math.round(viewportWidth * 0.68), 300);
  const step = posterWidth + POSTER_GAP;
  const onScroll = useAnimatedScrollHandler(event => {
    scrollX.value = event.contentOffset.x;
  });

  return (
    <View>
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={step}
        scrollEventThrottle={16}
        onScroll={onScroll}
        contentContainerStyle={{
          paddingHorizontal: (viewportWidth - posterWidth) / 2,
          paddingVertical: 8,
          gap: POSTER_GAP,
        }}
      >
        {items.map((item, index) => (
          <GamePoster
            key={item.id}
            item={item}
            index={index}
            step={step}
            width={posterWidth}
            scrollX={scrollX}
          />
        ))}
      </Animated.ScrollView>
      <View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          gap: 6,
          marginTop: 8,
        }}
      >
        {items.map((item, index) => (
          <CarouselDot
            key={item.id}
            index={index}
            step={step}
            scrollX={scrollX}
          />
        ))}
      </View>
    </View>
  );
}

function GamePoster({
  item,
  index,
  step,
  width,
  scrollX,
}: {
  item: PlaySceneItem;
  index: number;
  step: number;
  width: number;
  scrollX: SharedValue<number>;
}) {
  const { dark, ink, inkSoft } = usePlayInk();
  const reducedMotion = useReducedMotion();
  const artSize = Math.round(width * 0.82);

  const posterStyle = useAnimatedStyle(() => {
    const away = Math.abs(scrollX.value / step - index);
    return {
      transform: [
        {
          scale: reducedMotion
            ? 1
            : interpolate(away, [0, 1], [1, 0.92], Extrapolation.CLAMP),
        },
      ],
    };
  });
  const artStyle = useAnimatedStyle(() => {
    const offset = reducedMotion ? 0 : index - scrollX.value / step;
    return {
      transform: [
        {
          rotate: `${interpolate(
            offset,
            [-1, 0, 1],
            [-10, 0, 10],
            Extrapolation.CLAMP,
          )}deg`,
        },
      ],
    };
  });

  return (
    <Animated.View style={[{ width }, posterStyle]}>
      <PressScale accessibilityLabel={item.title} onPress={item.onPress}>
        <View
          style={{
            position: 'absolute',
            top: POSTER_RISE,
            right: 0,
            bottom: 0,
            left: 0,
            borderRadius: 34,
            overflow: 'hidden',
            backgroundColor: dark ? item.tintDark : item.tint,
          }}
        >
          <View
            style={{
              position: 'absolute',
              top: -width * 0.22,
              left: width * 0.05,
              width: width * 0.9,
              height: width * 0.9,
              borderRadius: width * 0.45,
              backgroundColor: dark
                ? 'rgba(255,255,255,0.08)'
                : 'rgba(255,255,255,0.45)',
            }}
          />
        </View>
        <Animated.View style={[{ alignItems: 'center' }, artStyle]}>
          <Art source={item.image} size={artSize} />
        </Animated.View>
        <View
          style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 22 }}
        >
          <AppText variant="title" align="center" color={ink} numberOfLines={1}>
            {item.title}
          </AppText>
          <AppText
            variant="caption"
            align="center"
            color={inkSoft}
            numberOfLines={2}
            style={{ minHeight: 32, marginTop: 2 }}
          >
            {item.caption}
          </AppText>
        </View>
      </PressScale>
    </Animated.View>
  );
}

function CarouselDot({
  index,
  step,
  scrollX,
}: {
  index: number;
  step: number;
  scrollX: SharedValue<number>;
}) {
  const theme = useTheme();
  const animated = useAnimatedStyle(() => {
    const away = Math.abs(scrollX.value / step - index);
    return {
      width: interpolate(away, [0, 1], [20, 7], Extrapolation.CLAMP),
      opacity: interpolate(away, [0, 1], [1, 0.3], Extrapolation.CLAMP),
    };
  });
  return (
    <Animated.View
      style={[
        { height: 7, borderRadius: 4, backgroundColor: theme.colors.primary },
        animated,
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Dates & Moments: arched windows with the keepsake standing on the sill.

export function ArchWindows({
  items,
  width,
}: {
  items: PlaySceneItem[];
  width: number;
}) {
  const { dark, ink, inkSoft } = usePlayInk();
  const gap = 18;
  const archWidth = Math.min((width - gap) / 2, 240);
  const archHeight = archWidth * 1.12;

  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap }}>
      {items.map(item => (
        <PressScale
          key={item.id}
          accessibilityLabel={item.title}
          onPress={item.onPress}
          style={{ width: archWidth, alignItems: 'center' }}
        >
          <View
            style={{
              position: 'absolute',
              top: 0,
              width: archWidth,
              height: archHeight,
              borderTopLeftRadius: archWidth / 2,
              borderTopRightRadius: archWidth / 2,
              borderBottomLeftRadius: 22,
              borderBottomRightRadius: 22,
              backgroundColor: dark ? item.tintDark : item.tint,
              padding: 8,
            }}
          >
            <View
              style={{
                flex: 1,
                borderTopLeftRadius: archWidth / 2 - 8,
                borderTopRightRadius: archWidth / 2 - 8,
                borderBottomLeftRadius: 15,
                borderBottomRightRadius: 15,
                borderWidth: 1.5,
                borderColor: dark
                  ? 'rgba(255,255,255,0.16)'
                  : 'rgba(255,255,255,0.85)',
              }}
            />
          </View>
          <View style={{ marginTop: archHeight - archWidth * 0.94 }}>
            <Art source={item.image} size={archWidth} />
          </View>
          <AppText
            variant="label"
            align="center"
            color={ink}
            numberOfLines={1}
            style={{
              alignSelf: 'stretch',
              fontSize: 16,
              lineHeight: 22,
              marginTop: 2,
            }}
          >
            {item.title}
          </AppText>
          <AppText
            variant="caption"
            align="center"
            color={inkSoft}
            numberOfLines={2}
            style={{ alignSelf: 'stretch' }}
          >
            {item.caption}
          </AppText>
        </PressScale>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Travel & Hangouts: an open sky, and a cinema with the lights down.

const SCENE_HEIGHT = 178;

export function SkyScene({
  item,
  width,
}: {
  item: PlaySceneItem;
  width: number;
}) {
  const { dark } = usePlayInk();
  const ink = dark ? '#F1F8FF' : '#12395A';
  const height = SCENE_HEIGHT;
  return (
    <PressScale
      accessibilityLabel={item.title}
      onPress={item.onPress}
      style={{
        width,
        height,
        borderRadius: 32,
        overflow: 'hidden',
        backgroundColor: dark ? '#1C3F60' : '#A9D8F7',
      }}
    >
      <Svg width={width} height={height} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="playSky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={dark ? '#142C48' : '#86C5F2'} />
            <Stop offset="1" stopColor={dark ? '#2C5C84' : '#D6EEFC'} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#playSky)" />
        <Circle
          cx={34}
          cy={30}
          r={54}
          fill={dark ? 'rgba(255,240,200,0.1)' : 'rgba(255,244,200,0.5)'}
        />
        <Path
          d={`M -10 ${height * 0.42} Q ${width * 0.28} ${height * 0.08} ${
            width * 0.6
          } ${height * 0.4}`}
          stroke="rgba(255,255,255,0.75)"
          strokeWidth={2}
          strokeDasharray="2 8"
          strokeLinecap="round"
          fill="none"
        />
        <Ellipse
          cx={width * 0.12}
          cy={height + 10}
          rx={width * 0.3}
          ry={34}
          fill="rgba(255,255,255,0.22)"
        />
        <Ellipse
          cx={width * 0.72}
          cy={height + 14}
          rx={width * 0.44}
          ry={42}
          fill="rgba(255,255,255,0.28)"
        />
      </Svg>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
        <SceneText item={item} ink={ink} />
        <View style={{ marginRight: 6 }}>
          <Drift>
            <Art source={item.image} size={height - 8} />
          </Drift>
        </View>
      </View>
    </PressScale>
  );
}

export function CinemaScene({
  item,
  width,
}: {
  item: PlaySceneItem;
  width: number;
}) {
  const height = SCENE_HEIGHT;
  const bulbs = Math.max(2, Math.floor((width - 44) / 22));
  const artCentre = height / 2 + 4;
  return (
    <PressScale
      accessibilityLabel={item.title}
      onPress={item.onPress}
      style={{
        width,
        height,
        borderRadius: 32,
        overflow: 'hidden',
        backgroundColor: '#5A2748',
      }}
    >
      <Svg
        width={width}
        height={height}
        style={{
          position: 'absolute',
          transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }],
        }}
      >
        <Defs>
          <LinearGradient id="playCinema" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#7A3558" />
            <Stop offset="1" stopColor="#3B1A3A" />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#playCinema)" />
        <Path
          d={`M ${width} 6 L ${artCentre - 70} ${height} L ${
            artCentre + 84
          } ${height} Z`}
          fill="rgba(255,226,180,0.13)"
        />
        <Circle
          cx={artCentre}
          cy={height / 2 + 8}
          r={height * 0.42}
          fill="rgba(255,226,180,0.24)"
        />
        {Array.from({ length: bulbs }, (_, index) => {
          const x = 22 + ((width - 44) * index) / (bulbs - 1);
          return (
            <Circle
              key={index}
              cx={x}
              cy={14}
              r={3}
              fill={index % 2 ? 'rgba(255,217,138,0.45)' : '#FFD98A'}
            />
          );
        })}
      </Svg>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ marginLeft: 8, marginTop: 14 }}>
          <Art source={item.image} size={height - 18} />
        </View>
        <SceneText item={item} ink="#FFF3E2" />
      </View>
    </PressScale>
  );
}

function SceneText({ item, ink }: { item: PlaySceneItem; ink: string }) {
  return (
    <View style={{ flex: 1, paddingHorizontal: 18 }}>
      <AppText variant="title" color={ink} numberOfLines={2}>
        {item.title}
      </AppText>
      <AppText
        variant="caption"
        color={ink}
        numberOfLines={3}
        style={{ marginTop: 2, opacity: 0.86 }}
      >
        {item.caption}
      </AppText>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Live Sync & Surprises: stops along one winding, dotted trail.

const STOP_HEIGHT = 128;
const STOP_ART = 128;
const STOP_DISC = 104;

export function WindingTrail({
  items,
  width,
}: {
  items: PlaySceneItem[];
  width: number;
}) {
  const { dark, ink, inkSoft } = usePlayInk();
  const height = STOP_HEIGHT * items.length;
  const centre = (index: number) => ({
    x: index % 2 === 0 ? STOP_ART / 2 : width - STOP_ART / 2,
    y: STOP_HEIGHT * (index + 0.5),
  });
  const trail = items
    .map((_, index) => {
      const to = centre(index);
      if (index === 0) {
        return `M ${to.x} ${to.y}`;
      }
      const from = centre(index - 1);
      return `C ${from.x} ${to.y} ${to.x} ${from.y} ${to.x} ${to.y}`;
    })
    .join(' ');

  return (
    <View style={{ width, height }}>
      <Svg
        width={width}
        height={height}
        style={{
          position: 'absolute',
          transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }],
        }}
      >
        <Path
          d={trail}
          stroke={dark ? 'rgba(190,160,255,0.55)' : 'rgba(142,84,248,0.42)'}
          strokeWidth={3}
          strokeDasharray="1 10"
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      {items.map((item, index) => {
        const artFirst = index % 2 === 0;
        return (
          <PressScale
            key={item.id}
            accessibilityLabel={item.title}
            onPress={item.onPress}
            style={{
              width,
              height: STOP_HEIGHT,
              flexDirection: artFirst ? 'row' : 'row-reverse',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <View
              style={{
                width: STOP_ART,
                height: STOP_ART,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  position: 'absolute',
                  width: STOP_DISC,
                  height: STOP_DISC,
                  borderRadius: STOP_DISC / 2,
                  backgroundColor: dark ? item.tintDark : item.tint,
                }}
              />
              <Art source={item.image} size={STOP_ART} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText
                variant="label"
                align={artFirst ? 'left' : 'right'}
                color={ink}
                numberOfLines={2}
                maxFontSizeMultiplier={1.2}
                style={{ fontSize: 18, lineHeight: 23 }}
              >
                {item.title}
              </AppText>
              <AppText
                variant="caption"
                align={artFirst ? 'left' : 'right'}
                color={inkSoft}
                numberOfLines={2}
                maxFontSizeMultiplier={1.2}
              >
                {item.caption}
              </AppText>
            </View>
          </PressScale>
        );
      })}
    </View>
  );
}
