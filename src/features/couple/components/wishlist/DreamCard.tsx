import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../../shared/hooks/useReducedMotion';
import { wishDaysUntil, type WishView } from '../../model/wishlist';
import { REACTION_GLYPH, categoryTint, statusTone } from './wishlistUi';

export function DreamCard({
  wish,
  partnerName,
  index,
  onPress,
}: {
  wish: WishView;
  partnerName: string;
  index: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const tone = statusTone(theme, wish.status);
  const days = wish.targetDate
    ? wishDaysUntil(wish.targetDate, new Date())
    : null;
  const owner =
    wish.addedBy === 'both'
      ? t('wishlist.addedBoth')
      : wish.addedBy === 'me'
      ? t('wishlist.addedMe')
      : t('wishlist.addedPartner', { partner: partnerName });
  const reaction = wish.reactions[0];

  return (
    <Animated.View
      entering={
        reducedMotion
          ? undefined
          : FadeInDown.delay(Math.min(index, 6) * 40).duration(240)
      }
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={wish.title}
        style={({ pressed }) => ({
          opacity: pressed ? 0.92 : 1,
        })}
      >
        <View
          style={{
            backgroundColor: theme.colors.surface,
            borderRadius: theme.radius.xl,
            overflow: 'hidden',
            ...theme.shadows.sm,
          }}
        >
          {wish.coverUrl ? (
            <Image
              source={{ uri: wish.coverUrl }}
              style={{
                width: '100%',
                height: 188,
                opacity: wish.status === 'completed' ? 0.82 : 1,
              }}
            />
          ) : (
            <View
              style={{
                height: 88,
                backgroundColor: categoryTint(theme, wish.category),
                justifyContent: 'flex-end',
                padding: theme.spacing.lg,
              }}
            >
              <AppText variant="caption" color={theme.colors.textSecondary}>
                {t(`wishlist.categories.${wish.category}`)}
              </AppText>
            </View>
          )}
          <View style={{ padding: theme.spacing.lg, gap: theme.spacing.sm }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: theme.spacing.sm,
              }}
            >
              <View
                style={{
                  backgroundColor: tone.background,
                  borderRadius: theme.radius.pill,
                  paddingHorizontal: theme.spacing.sm,
                  paddingVertical: 3,
                }}
              >
                <AppText variant="caption" color={tone.color}>
                  {t(`wishlist.statuses.${wish.status}`)}
                </AppText>
              </View>
              <AppText variant="caption" color={theme.colors.textSecondary}>
                {owner}
              </AppText>
            </View>
            <AppText variant="title" numberOfLines={2}>
              {wish.title}
            </AppText>
            {wish.description ? (
              <AppText color={theme.colors.textSecondary} numberOfLines={2}>
                {wish.description}
              </AppText>
            ) : null}
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: theme.spacing.sm,
                alignItems: 'center',
              }}
            >
              {wish.mutual ? (
                <AppText variant="caption" color={theme.colors.primary}>
                  {t('wishlist.mutualBadge')}
                </AppText>
              ) : null}
              {reaction ? (
                <AppText variant="caption">
                  {REACTION_GLYPH[reaction.reaction]}
                </AppText>
              ) : null}
              {days !== null && wish.status !== 'completed' ? (
                <AppText variant="caption" color={theme.colors.textSecondary}>
                  {days > 0
                    ? t('wishlist.countdown', { count: days })
                    : days === 0
                    ? t('wishlist.countdownToday')
                    : t('wishlist.countdownPast')}
                </AppText>
              ) : null}
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}
