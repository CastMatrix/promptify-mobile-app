import { View } from 'react-native';

import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { CompanionPet } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

export function petStageLabel(level: number): string {
  if (level >= 5) {
    return `Stage ${level}: Grove`;
  }
  if (level >= 4) {
    return `Stage ${level}: Bloom`;
  }
  if (level >= 3) {
    return `Stage ${level}: Leaf`;
  }
  return `Stage ${level}: Sprout`;
}

export function petTitle(pet: CompanionPet): string {
  return pet.species === 'bonsai_fox' ? 'Bonsai Fox' : 'Sprout Cat';
}

export function CompanionPetCard() {
  const theme = useTheme();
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
            {`🔥 ${pet.streakDays}d`}
          </AppText>
        </View>
      </View>
      <AppText>{`${pet.name} · ${petStageLabel(pet.level)}`}</AppText>
      <AppText color={healthColor}>
        {pet.healthState === 'thriving'
          ? 'Thriving'
          : pet.healthState === 'happy'
          ? 'Happy'
          : 'Wilting'}
      </AppText>
      <AppText color={theme.colors.textSecondary}>
        {`${pet.userCheckedInToday ? 'You ✓' : 'You · waiting'}  ·  ${
          pet.partnerCheckedInToday ? `${partner} ✓` : `Waiting on ${partner}`
        }`}
      </AppText>
      <AppButton
        label={
          pet.userCheckedInToday ? 'Checked in today' : 'Log daily check-in'
        }
        disabled={pet.userCheckedInToday}
        onPress={() => checkIn('you')}
      />
      <AppButton
        label={
          pet.partnerCheckedInToday
            ? `${partner} already checked in`
            : `Simulate ${partner}'s check-in`
        }
        variant="secondary"
        disabled={pet.partnerCheckedInToday}
        onPress={() => checkIn('partner')}
      />
      <AppButton
        label={wilting ? 'Revive' : 'Test wilt'}
        variant="outline"
        onPress={() => setPetHealth(wilting ? 'thriving' : 'wilting')}
      />
    </View>
  );
}
