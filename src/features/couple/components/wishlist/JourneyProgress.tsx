import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../../shared/hooks/useReducedMotion';
import { formatNumber } from '../../../../localization/formatting';
import type { WishlistStatistics } from '../../model/wishlist';

export function JourneyProgress({ stats }: { stats: WishlistStatistics }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const width = Math.max(0, Math.min(100, stats.percent));
  const fillStyle = useAnimatedStyle(() => ({
    width: reducedMotion
      ? `${width}%`
      : withTiming(`${width}%`, { duration: 280 }),
  }));

  const waitingCopy =
    stats.pending === 0
      ? t('wishlist.journeyComplete')
      : stats.pending === 1
      ? t('wishlist.journeyWaitingOne')
      : t('wishlist.journeyWaiting', { count: formatNumber(stats.pending) });

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: theme.spacing.md,
        }}
      >
        <AppText variant="label">{t('wishlist.journey')}</AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('wishlist.journeyCount', {
            done: formatNumber(stats.completed),
            total: formatNumber(stats.total),
          })}
        </AppText>
      </View>
      <View
        style={{
          height: 4,
          borderRadius: 4,
          backgroundColor:
            theme.mode === 'dark'
              ? theme.colors.border
              : 'rgba(255,255,255,0.7)',
          overflow: 'hidden',
        }}
      >
        <Animated.View
          style={[
            {
              height: 4,
              backgroundColor: theme.colors.primary,
            },
            fillStyle,
          ]}
        />
      </View>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {waitingCopy}
      </AppText>
    </View>
  );
}
