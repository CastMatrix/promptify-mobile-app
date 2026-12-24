import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { formatNumber } from '../../../../localization/formatting';
import {
  WISH_CATEGORIES,
  type WishCategory,
  type WishlistStatistics,
} from '../../model/wishlist';
import { categoryTint } from './wishlistUi';

export function DreamCategorySelector({
  stats,
  selected,
  onSelect,
}: {
  stats: WishlistStatistics;
  selected: WishCategory | null;
  onSelect: (category: WishCategory | null) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
      {WISH_CATEGORIES.map(category => {
        const active = selected === category;
        const count = stats.categories[category].total;
        return (
          <Pressable
            key={category}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${t(
              `wishlist.categories.${category}`,
            )}, ${count}`}
            onPress={() => onSelect(active ? null : category)}
            style={{
              flex: 1,
              minHeight: 80,
              borderRadius: theme.radius.lg,
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.xs,
              backgroundColor: categoryTint(theme, category),
              borderWidth: active ? 1.5 : 0,
              borderColor: theme.colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
            }}
          >
            <AppText variant="caption" align="center" numberOfLines={2}>
              {t(`wishlist.categories.${category}`)}
            </AppText>
            <AppText variant="label" align="center">
              {formatNumber(count)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
