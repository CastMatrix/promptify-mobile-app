import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation();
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
        {t('play.tiles.moodWeather.title')}
      </AppText>
      <AppText variant="title" color={theme.colors.onSecondary}>
        {t(`viral.weatherLook.${weather.weatherMode}`, {
          defaultValue: look.label,
        })}
      </AppText>
      <AppText color={theme.colors.onSecondary}>
        {t('moodWeatherCard.widgetLine')}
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
            label={t(`viral.weatherLook.${mode}`, {
              defaultValue: WEATHER_LOOK[mode].label,
            })}
            variant={weather.weatherMode === mode ? 'primary' : 'outline'}
            fullWidth={false}
            onPress={() => setWeatherMode(mode)}
          />
        ))}
      </View>
      <AppButton
        label={
          weather.autoSyncWithMoods
            ? t('moodWeatherCard.syncOn')
            : t('moodWeatherCard.syncOff')
        }
        variant={weather.autoSyncWithMoods ? 'secondary' : 'ghost'}
        onPress={() => setAutoMoodWeather(!weather.autoSyncWithMoods)}
      />
    </View>
  );
}
