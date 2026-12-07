import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { AppButton, AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { WEATHER_LOOK } from '../model/viralCopy';
import type { MoodWeather } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';
import { RadarHalfHeartCard } from '../components/viral/RadarHalfHeartCard';
import { RedHandedDinnerCard } from '../components/viral/RedHandedDinnerCard';
import { SplitSnapScratchCard } from '../components/viral/SplitSnapScratchCard';
import { SuitcaseCareCard } from '../components/viral/SuitcaseCareCard';
import { TelepathyStickerCard } from '../components/viral/TelepathyStickerCard';
import { WalkieTalkieCard } from '../components/viral/WalkieTalkieCard';

const WEATHERS: MoodWeather['weatherMode'][] = [
  'sunny_glow',
  'cozy_rain',
  'late_neon',
  'date_sparks',
];

export function ViralLabScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const weather = useCoupleStore(state => state.moodWeather);
  const setWeatherMode = useCoupleStore(state => state.setWeatherMode);
  const setAutoMoodWeather = useCoupleStore(state => state.setAutoMoodWeather);
  const look = WEATHER_LOOK[weather.weatherMode];

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <AppText variant="headline">Viral & Fun</AppText>
        <AppButton
          label="Close"
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>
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
      <RedHandedDinnerCard />
      <WalkieTalkieCard />
      <SuitcaseCareCard />
      <SplitSnapScratchCard />
      <TelepathyStickerCard />
      <RadarHalfHeartCard />
    </Screen>
  );
}
