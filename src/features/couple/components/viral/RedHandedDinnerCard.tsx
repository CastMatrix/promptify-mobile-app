import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppButton,
  AppSwitch,
  AppText,
} from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { RED_HANDED_BADGES } from '../../model/viralCopy';
import type { RedHandedBadge } from '../../model/types';
import { useCoupleStore } from '../../store/useCoupleStore';
import { LabCard } from './LabCard';

const CATEGORIES: RedHandedBadge['category'][] = [
  'scrolling',
  'coding',
  'late_night',
];

export function RedHandedDinnerCard() {
  const theme = useTheme();
  const { t } = useTranslation();
  const badge = useCoupleStore(state => state.redHandedBadge);
  const dinner = useCoupleStore(state => state.dinnerTable);
  const setRedHandedOptIn = useCoupleStore(state => state.setRedHandedOptIn);
  const setRedHandedCategory = useCoupleStore(
    state => state.setRedHandedCategory,
  );
  const setUserEating = useCoupleStore(state => state.setUserEating);
  const setPartnerEating = useCoupleStore(state => state.setPartnerEating);

  return (
    <LabCard title={t('redHanded.title')}>
      <AppSwitch
        label={t('redHanded.shareSwitch')}
        value={badge.optIn}
        onValueChange={setRedHandedOptIn}
      />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {CATEGORIES.map(category => (
          <AppButton
            key={category}
            label={t(`viral.badges.${category}`, {
              defaultValue: RED_HANDED_BADGES[category],
            })}
            variant={badge.category === category ? 'primary' : 'outline'}
            fullWidth={false}
            onPress={() => setRedHandedCategory(category)}
          />
        ))}
      </View>
      <AppText color={theme.colors.textSecondary}>
        {badge.optIn
          ? t(`viral.badges.${badge.category}`, {
              defaultValue: badge.activeBadge,
            })
          : t('redHanded.privateLine')}
      </AppText>
      <AppSwitch
        label={t('redHanded.eatingSwitch')}
        value={dinner.userEatingNow}
        onValueChange={setUserEating}
      />
      <AppButton
        label={
          dinner.partnerEatingNow
            ? t('redHanded.candleLitButton')
            : t('redHanded.lightCandleButton')
        }
        variant={dinner.partnerEatingNow ? 'secondary' : 'outline'}
        onPress={() => setPartnerEating(!dinner.partnerEatingNow)}
      />
      <View
        style={{
          borderRadius: theme.radius.lg,
          padding: theme.spacing.md,
          backgroundColor: dinner.userEatingNow
            ? theme.colors.secondary
            : theme.colors.surfaceElevated,
        }}
      >
        <AppText>
          {dinner.userEatingNow
            ? t('redHanded.tableLit')
            : t('redHanded.tableDark')}
        </AppText>
        <AppText variant="caption">{dinner.userMealLabel}</AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {`${dinner.partnerMealLabel}${
            dinner.partnerEatingNow ? t('redHanded.partnerEatingSuffix') : ''
          }`}
        </AppText>
      </View>
    </LabCard>
  );
}
