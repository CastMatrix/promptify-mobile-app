import { useEffect } from 'react';
import { Image, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import { SoftCard } from '../../couple/components/SoftCard';
import type { RecordReveal } from '../model/types';

/** The surprise tucked inside the sleeve, shown once the last track has played. */
export function RevealCard({
  reveal,
  fromName,
}: {
  reveal: RecordReveal;
  fromName: string | null;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();
  const shown = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    shown.value = withTiming(1, {
      duration: reduced ? 1 : 700,
      easing: Easing.out(Easing.cubic),
    });
  }, [reduced, shown]);

  const style = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [
      { translateY: (1 - shown.value) * 24 },
      { scale: 0.96 + shown.value * 0.04 },
    ],
  }));

  const photoSize = Math.min(width - 80, 320);

  return (
    <Animated.View style={style} accessibilityLiveRegion="polite">
      <SoftCard>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {fromName
            ? t('vinyl.tuckedBy', { name: fromName })
            : t('vinyl.tucked')}
        </AppText>
        {reveal.photoUrl ? (
          <Image
            accessibilityLabel={t('vinyl.hiddenPhotoLabel')}
            source={{ uri: reveal.photoUrl }}
            style={{
              width: photoSize,
              height: photoSize,
              alignSelf: 'center',
              borderRadius: theme.radius.lg,
            }}
          />
        ) : null}
        {reveal.message ? (
          <AppText variant="bodyLarge">{reveal.message}</AppText>
        ) : null}
      </SoftCard>
    </Animated.View>
  );
}
