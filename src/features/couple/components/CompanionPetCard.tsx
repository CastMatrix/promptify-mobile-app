import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import i18n from '../../../localization/i18n';
import { formatNumber } from '../../../localization/formatting';
import type { CompanionPet } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

export function petStageLabel(level: number): string {
  const stageKey =
    level >= 5
      ? 'pet.stages.grove'
      : level >= 4
      ? 'pet.stages.bloom'
      : level >= 3
      ? 'pet.stages.leaf'
      : 'pet.stages.sprout';
  return i18n.t('pet.stageLevel', { level, name: i18n.t(stageKey) });
}

export function petTitle(pet: CompanionPet): string {
  return pet.species === 'bonsai_fox'
    ? i18n.t('pet.species.fox')
    : i18n.t('pet.species.cat');
}

export function CompanionPetCard() {
  const theme = useTheme();
  const { t } = useTranslation();
  const partner = useCoupleStore(state => state.partner);
  const pet = useCoupleStore(state => state.companionPet);
  const checkIn = useCoupleStore(state => state.checkInCompanion);
  const setPetHealth = useCoupleStore(state => state.setPetHealth);
  const wilting = pet.healthState === 'wilting';
  const healthColor =
    pet.healthState === 'thriving'
      ? theme.colors.success
      : pet.healthState === 'happy'
      ? theme.colors.secondary
      : theme.colors.primary;

  return (
    <View
      style={{
        gap: theme.spacing.md,
        backgroundColor: theme.mode === 'dark' ? '#2A2440' : '#F6F1FF',
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        ...theme.shadows.sm,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: theme.spacing.sm,
        }}
      >
        <AppText variant="title">{`${
          pet.species === 'bonsai_fox' ? '🦊' : '🐱'
        } ${petTitle(pet)}`}</AppText>
        <View
          style={{
            backgroundColor: theme.colors.secondary,
            borderRadius: theme.radius.pill,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm,
          }}
        >
          <AppText variant="label" color={theme.colors.onSecondary}>
            {t('pet.streakPill', { days: formatNumber(pet.streakDays) })}
          </AppText>
        </View>
      </View>
      <AppText>{`${pet.name} · ${petStageLabel(pet.level)}`}</AppText>
      <AppText color={healthColor}>
        {pet.healthState === 'thriving'
          ? t('pet.healthThriving')
          : pet.healthState === 'happy'
          ? t('pet.healthHappy')
          : t('pet.healthWilting')}
      </AppText>
      <AppText color={theme.colors.textSecondary}>
        {`${
          pet.userCheckedInToday ? t('pet.youChecked') : t('pet.youWaiting')
        }  ·  ${
          pet.partnerCheckedInToday
            ? t('pet.partnerChecked', { partner })
            : t('pet.waitingOn', { partner })
        }`}
      </AppText>
      <AppButton
        label={
          pet.userCheckedInToday
            ? t('pet.checkedInButton')
            : t('pet.checkInButton')
        }
        disabled={pet.userCheckedInToday}
        onPress={() => checkIn('you')}
      />
      <AppButton
        label={
          pet.partnerCheckedInToday
            ? t('pet.partnerCheckedButton', { partner })
            : t('pet.simulateCheckInButton', { partner })
        }
        variant="secondary"
        disabled={pet.partnerCheckedInToday}
        onPress={() => checkIn('partner')}
      />
      <AppButton
        label={wilting ? t('pet.reviveButton') : t('pet.wiltButton')}
        variant="outline"
        onPress={() => setPetHealth(wilting ? 'thriving' : 'wilting')}
      />
    </View>
  );
}
