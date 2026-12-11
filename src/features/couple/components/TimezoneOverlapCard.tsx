import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '../../../localization/formatting';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useCoupleStore } from '../store/useCoupleStore';

export function TimezoneOverlapCard() {
  const theme = useTheme();
  const { t } = useTranslation();
  const overlap = useCoupleStore(state => state.timezoneOverlap);
  const toggleYourFreeHour = useCoupleStore(state => state.toggleYourFreeHour);
  const free = overlap.slots.filter(slot => slot.isOverlap);
  const first = free[0];
  const last = free[free.length - 1];
  const summary =
    first && last
      ? t('timezoneCard.bestOverlap', {
          start: first.hourLabel,
          end: last.hourLabel,
        })
      : t('timezoneCard.noOverlap');

  return (
    <View
      style={{
        gap: theme.spacing.md,
        backgroundColor: theme.mode === 'dark' ? '#3A3020' : '#FFF6DE',
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        ...theme.shadows.sm,
      }}
    >
      <AppText variant="label">{t('timezoneCard.heading')}</AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: theme.spacing.sm,
        }}
      >
        <AppText>{overlap.yourTzLabel}</AppText>
        <AppText color={theme.colors.textSecondary}>
          {t('timezoneCard.apartLine', {
            tz: overlap.partnerTzLabel,
            hours: formatNumber(overlap.offsetHoursDiff),
          })}
        </AppText>
      </View>
      <View
        style={{
          backgroundColor: theme.colors.secondary,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.md,
        }}
      >
        <AppText color={theme.colors.onSecondary}>{summary}</AppText>
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {overlap.slots.map(slot => (
          <Pressable
            key={slot.hourLabel}
            accessibilityRole="button"
            accessibilityState={{ selected: slot.isOverlap }}
            onPress={() => toggleYourFreeHour(slot.hourLabel)}
            style={{
              minWidth: 72,
              minHeight: 64,
              borderRadius: theme.radius.lg,
              alignItems: 'center',
              justifyContent: 'center',
              padding: theme.spacing.sm,
              backgroundColor: slot.isOverlap
                ? theme.colors.primary
                : theme.colors.surfaceElevated,
              opacity: slot.yourFree || slot.partnerFree ? 1 : 0.45,
            }}
          >
            <AppText
              variant="label"
              color={
                slot.isOverlap ? theme.colors.onPrimary : theme.colors.text
              }
            >
              {slot.hourLabel}
            </AppText>
          </Pressable>
        ))}
      </View>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {t('timezoneCard.hint')}
      </AppText>
    </View>
  );
}
