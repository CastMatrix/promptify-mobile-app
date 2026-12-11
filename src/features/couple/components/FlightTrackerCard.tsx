import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppButton,
  AppInput,
  AppText,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { FlightStatus } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

const PRESETS: { id: FlightStatus; label: string }[] = [
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'in_air', label: 'In Air 68%' },
  { id: 'landed', label: 'Landed' },
];

const PRESET_KEYS: Record<FlightStatus, string> = {
  scheduled: 'flight.presets.scheduled',
  in_air: 'flight.presets.inAir',
  landed: 'flight.presets.landed',
};

export function FlightTrackerCard() {
  const theme = useTheme();
  const { t } = useTranslation();
  const flight = useCoupleStore(state => state.flightTracker);
  const trackFlight = useCoupleStore(state => state.trackFlight);
  const setFlightStatus = useCoupleStore(state => state.setFlightStatus);
  const [draft, setDraft] = useState(flight.flightNumber);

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
      <AppText variant="label">{t('flight.heading')}</AppText>
      <AppInput
        label={t('flight.numberField')}
        value={draft}
        autoCapitalize="characters"
        onChangeText={setDraft}
        placeholder="6E-5312"
      />
      <AppButton
        label={t('flight.trackButton')}
        onPress={() => {
          if (draft.trim().length > 0) {
            trackFlight(draft);
          }
        }}
      />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {PRESETS.map(option => (
          <AppButton
            key={option.id}
            label={t(PRESET_KEYS[option.id], { defaultValue: option.label })}
            variant={flight.status === option.id ? 'primary' : 'outline'}
            fullWidth={false}
            onPress={() => setFlightStatus(option.id)}
          />
        ))}
      </View>
      <AppText variant="title">
        {`${flight.originCode} → ${flight.destinationCode}`}
      </AppText>
      <AppText color={theme.colors.textSecondary}>
        {`${flight.flightNumber} · ${flight.departureTimeLocal} – ${flight.arrivalTimeLocal}`}
      </AppText>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: flight.progressPercent }}
        style={{
          height: 10,
          borderRadius: theme.radius.pill,
          backgroundColor: theme.colors.border,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: `${flight.progressPercent}%`,
            height: '100%',
            backgroundColor: theme.colors.primary,
          }}
        />
      </View>
      <AppText>{flight.landingCountdownLabel}</AppText>
    </View>
  );
}
