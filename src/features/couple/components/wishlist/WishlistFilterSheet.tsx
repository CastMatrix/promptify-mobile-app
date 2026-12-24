import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppBottomSheet,
  AppButton,
  AppText,
} from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import type { WishFilter, WishSort } from '../../model/wishlist';

const FILTERS: WishFilter[] = [
  'all',
  'mine',
  'partner',
  'shared',
  'mutual',
  'completed',
];
const SORTS: WishSort[] = ['recent', 'oldest', 'priority', 'target'];

export function WishlistFilterSheet({
  visible,
  filter,
  sort,
  onClose,
  onFilter,
  onSort,
}: {
  visible: boolean;
  filter: WishFilter;
  sort: WishSort;
  onClose: () => void;
  onFilter: (filter: WishFilter) => void;
  onSort: (sort: WishSort) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <AppBottomSheet
      visible={visible}
      title={t('wishlist.filterTitle')}
      onClose={onClose}
    >
      <ScrollView
        style={{ maxHeight: 420 }}
        contentContainerStyle={{ gap: theme.spacing.lg }}
      >
        <View style={{ gap: theme.spacing.sm }}>
          <AppText variant="label">{t('wishlist.filterSection')}</AppText>
          {FILTERS.map(option => (
            <ChoiceRow
              key={option}
              label={t(`wishlist.filters.${option}`)}
              selected={filter === option}
              onPress={() => onFilter(option)}
            />
          ))}
        </View>
        <View style={{ gap: theme.spacing.sm }}>
          <AppText variant="label">{t('wishlist.sortSection')}</AppText>
          {SORTS.map(option => (
            <ChoiceRow
              key={option}
              label={t(`wishlist.sorts.${option}`)}
              selected={sort === option}
              onPress={() => onSort(option)}
            />
          ))}
        </View>
        <AppButton label={t('common.done')} onPress={onClose} />
      </ScrollView>
    </AppBottomSheet>
  );
}

function ChoiceRow({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        minHeight: 48,
        borderRadius: theme.radius.lg,
        paddingHorizontal: theme.spacing.lg,
        justifyContent: 'center',
        backgroundColor: selected
          ? theme.mode === 'dark'
            ? '#3A2A55'
            : '#EDE4FC'
          : theme.colors.surface,
        borderWidth: 1,
        borderColor: selected ? theme.colors.primary : theme.colors.border,
      }}
    >
      <AppText variant={selected ? 'bodyStrong' : 'body'}>{label}</AppText>
    </Pressable>
  );
}
