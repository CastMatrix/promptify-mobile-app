import { View } from 'react-native';

import { AppButton, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { WEATHER_LOOK } from '../../model/viralCopy';
import type { MoodWeather } from '../../model/types';
import { useCoupleStore } from '../../store/useCoupleStore';

const WEATHERS: MoodWeather['weatherMode'][] = [
  'sunny_glow',
  'cozy_rain',
  'late_neon',
  'date_sparks',
];

export function MoodWeatherCard() {
  const theme = useTheme();
  const weather = useCoupleStore(state => state.moodWeather);
  const setWeatherMode = useCoupleStore(state => state.setWeatherMode);
  const setAutoMoodWeather = useCoupleStore(state => state.setAutoMoodWeather);
  const look = WEATHER_LOOK[weather.weatherMode];

  return (
    <View
      style={{
        gap: theme.spacing.sm,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        backgroundColor: look.wash,
      }}
    >
      <AppText variant="label" color={look.accent}>
        Mood weather
      </AppText>
      <AppText variant="title" color={theme.colors.onSecondary}>
        {look.label}
      </AppText>
      <AppText color={theme.colors.onSecondary}>
        This wash shows on the home widget.
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {WEATHERS.map(mode => (
          <AppButton
            key={mode}
            label={WEATHER_LOOK[mode].label}
            variant={weather.weatherMode === mode ? 'primary' : 'outline'}
            fullWidth={false}
            onPress={() => setWeatherMode(mode)}
          />
        ))}
      </View>
      <AppButton
        label={
          weather.autoSyncWithMoods
            ? 'Mood sync on'
            : 'Sync wallpaper with mood'
        }
        variant={weather.autoSyncWithMoods ? 'secondary' : 'ghost'}
        onPress={() => setAutoMoodWeather(!weather.autoSyncWithMoods)}
      />
    </View>
  );
}
