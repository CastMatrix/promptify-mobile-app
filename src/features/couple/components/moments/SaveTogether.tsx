import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  FadeInUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppButton, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { BeatingHeart, HeartBurst } from './motion';

/** The finished card folds down onto a scrapbook page, then a heart lands. */
export function SaveTogether({
  card,
  partner,
  onOpen,
  onDone,
}: {
  card: ReactNode;
  partner: string;
  onOpen: () => void;
  onDone: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const fold = useSharedValue(0);
  const settle = useSharedValue(reducedMotion ? 1 : 0);
  const heart = useSharedValue(reducedMotion ? 1 : 0);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    fold.value = withDelay(
      500,
      withSequence(
        withTiming(1, { duration: 520, easing: Easing.inOut(Easing.quad) }),
        withSpring(0, { damping: 11, stiffness: 120 }),
      ),
    );
    settle.value = withDelay(
      500,
      withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) }),
    );
    heart.value = withDelay(1550, withSpring(1, { damping: 7 }));
    const timer = setTimeout(() => setBurst(1), 1600);
    return () => clearTimeout(timer);
  }, [fold, heart, reducedMotion, settle]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { translateY: -24 * (1 - settle.value) },
      { rotateX: `${fold.value * 72}deg` },
      { rotateZ: `${settle.value * -4}deg` },
      { scale: 1 - settle.value * 0.26 },
    ],
  }));
  const pageStyle = useAnimatedStyle(() => ({
    opacity: settle.value,
    transform: [{ scale: 0.9 + settle.value * 0.1 }],
  }));
  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heart.value }],
  }));

  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: theme.spacing.xxl }}>
      <View style={{ justifyContent: 'center' }}>
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: '#FFF9EC',
              borderRadius: 10,
              borderLeftWidth: 18,
              borderLeftColor: '#C98A6B',
              ...theme.shadows.lg,
            },
            pageStyle,
          ]}
        >
          <View
            style={{
              flex: 1,
              justifyContent: 'space-evenly',
              paddingLeft: 8,
            }}
          >
            {[0, 1, 2, 3, 4].map(hole => (
              <View
                key={hole}
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 5,
                  backgroundColor: '#E4D4BC',
                }}
              />
            ))}
          </View>
        </Animated.View>
        <Animated.View style={cardStyle}>{card}</Animated.View>
        <Animated.View
          style={[{ position: 'absolute', right: 20, bottom: 14 }, heartStyle]}
        >
          <BeatingHeart size={38} />
        </Animated.View>
        <HeartBurst trigger={burst} />
      </View>

      <Animated.View
        accessibilityLiveRegion="polite"
        entering={reducedMotion ? undefined : FadeInUp.delay(1700)}
        style={{ gap: theme.spacing.lg }}
      >
        <View style={{ gap: theme.spacing.xs }}>
          <AppText variant="title" align="center">
            {t('specialMoment.saved.title')}
          </AppText>
          <AppText align="center">
            {t('specialMoment.savedToast', { partner })}
          </AppText>
        </View>
        <AppButton label={t('specialMoment.saved.open')} onPress={onOpen} />
        <AppButton
          label={t('specialMoment.saved.done')}
          variant="ghost"
          onPress={onDone}
        />
      </Animated.View>
    </View>
  );
}
