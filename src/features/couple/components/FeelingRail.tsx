import { useEffect, useRef, useState } from 'react';
import { Pressable, View, type ScrollViewInstance } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { TRIVIA_CATEGORIES, type TriviaCategory } from '../model/trivia';
import { TriviaMark } from './TriviaMark';

const GAP = 8;
const VISIBLE_ITEMS = 3.45;

export function FeelingRail({
  disabled,
  dark,
  onPick,
}: {
  disabled: boolean;
  dark: boolean;
  onPick: (category: TriviaCategory) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const responsive = useResponsive();
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollX = useSharedValue(0);
  const maxScroll = useSharedValue(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [atEnd, setAtEnd] = useState(false);

  const inset = responsive.horizontalPadding;
  const itemWidth =
    viewportWidth > 0
      ? Math.max(
          84,
          Math.round((viewportWidth - inset - GAP * 3) / VISIBLE_ITEMS),
        )
      : 92;
  const step = itemWidth + GAP;
  const overflow = Math.max(contentWidth - viewportWidth, 0);

  useEffect(() => {
    maxScroll.value = overflow;
  }, [maxScroll, overflow]);

  useEffect(() => {
    if (reducedMotion || viewportWidth <= 0 || overflow < 24) {
      return;
    }
    const away = setTimeout(() => {
      scrollRef.current?.scrollTo({ x: 18, animated: true });
    }, 520);
    const back = setTimeout(() => {
      scrollRef.current?.scrollTo({ x: 0, animated: true });
    }, 1080);
    return () => {
      clearTimeout(away);
      clearTimeout(back);
    };
  }, [overflow, reducedMotion, viewportWidth]);

  const leftFade = useAnimatedStyle(() => ({
    opacity: interpolate(scrollX.value, [0, 20], [0, 1], Extrapolation.CLAMP),
  }));
  const rightFade = useAnimatedStyle(() => {
    const max = Math.max(maxScroll.value, 1);
    return {
      opacity: interpolate(
        scrollX.value,
        [max - 20, max],
        [1, 0],
        Extrapolation.CLAMP,
      ),
    };
  });

  return (
    <View style={{ marginHorizontal: -inset, gap: 10 }}>
      <View
        onLayout={event => setViewportWidth(event.nativeEvent.layout.width)}
      >
        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          nestedScrollEnabled
          decelerationRate="fast"
          snapToInterval={step}
          snapToAlignment="start"
          disableIntervalMomentum
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={event => {
            const x = event.nativeEvent.contentOffset.x;
            scrollX.value = x;
            const max = Math.max(
              event.nativeEvent.contentSize.width -
                event.nativeEvent.layoutMeasurement.width,
              0,
            );
            setAtEnd(max > 8 && x >= max - 10);
          }}
          onContentSizeChange={width => setContentWidth(width)}
          contentContainerStyle={{
            gap: GAP,
            paddingHorizontal: inset,
            paddingVertical: 4,
          }}
        >
          {TRIVIA_CATEGORIES.map(category => (
            <Pressable
              key={category}
              accessibilityRole="button"
              accessibilityHint={t(`trivia.categoryHint.${category}`)}
              disabled={disabled}
              onPress={() => onPick(category)}
              style={{
                width: itemWidth,
                alignItems: 'center',
                gap: 6,
                opacity: disabled ? 0.45 : 1,
              }}
            >
              <TriviaMark name={category} size={58} dark={dark} />
              <AppText
                align="center"
                numberOfLines={2}
                style={{
                  fontSize: 13,
                  lineHeight: 17,
                  fontWeight: '700',
                  color: theme.colors.text,
                }}
              >
                {t(`trivia.category.${category}`)}
              </AppText>
            </Pressable>
          ))}
        </Animated.ScrollView>
        <Animated.View
          pointerEvents="none"
          style={[
            { position: 'absolute', top: 0, bottom: 0, left: 0, width: 36 },
            leftFade,
          ]}
        >
          <EdgeFade side="left" color={theme.colors.background} />
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[
            { position: 'absolute', top: 0, bottom: 0, right: 0, width: 64 },
            rightFade,
          ]}
        >
          <EdgeFade side="right" color={theme.colors.background} />
        </Animated.View>
      </View>

      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          paddingHorizontal: inset,
        }}
      >
        {TRIVIA_CATEGORIES.map((category, index) => (
          <FeelingDot
            key={category}
            index={index}
            count={TRIVIA_CATEGORIES.length}
            scrollX={scrollX}
            maxScroll={maxScroll}
            color={theme.colors.primary}
          />
        ))}
      </View>
      <AppText
        align="center"
        color={theme.colors.textSecondary}
        style={{ fontSize: 12, lineHeight: 16, paddingHorizontal: inset }}
      >
        {atEnd ? t('trivia.feelingSwipeBack') : t('trivia.feelingSwipe')}
      </AppText>
    </View>
  );
}

function EdgeFade({ side, color }: { side: 'left' | 'right'; color: string }) {
  const id = `feelingFade${side}`;
  return (
    <Svg width="100%" height="100%">
      <Defs>
        <LinearGradient
          id={id}
          x1={side === 'right' ? '0' : '1'}
          y1="0"
          x2={side === 'right' ? '1' : '0'}
          y2="0"
        >
          <Stop offset="0" stopColor={color} stopOpacity="0" />
          <Stop offset="0.62" stopColor={color} stopOpacity="0.22" />
          <Stop offset="1" stopColor={color} stopOpacity="0.5" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

function FeelingDot({
  index,
  count,
  scrollX,
  maxScroll,
  color,
}: {
  index: number;
  count: number;
  scrollX: SharedValue<number>;
  maxScroll: SharedValue<number>;
  color: string;
}) {
  const style = useAnimatedStyle(() => {
    const max = Math.max(maxScroll.value, 1);
    const progress = Math.min(Math.max(scrollX.value / max, 0), 1);
    const position = progress * Math.max(count - 1, 1);
    const distance = Math.abs(position - index);
    const near = interpolate(distance, [0, 1], [1, 0], Extrapolation.CLAMP);
    return {
      width: 7 + near * 12,
      opacity: 0.28 + near * 0.72,
    };
  });

  return (
    <Animated.View
      style={[
        {
          height: 7,
          borderRadius: 99,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}
