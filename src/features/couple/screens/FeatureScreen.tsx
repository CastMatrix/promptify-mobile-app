import type {
  CoupleStackParamList,
  FeatureId,
} from '../../../app/navigation/CoupleNavigator';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { PlayFrame } from '../components/PlayFrame';
import { CompanionPetCard } from '../components/CompanionPetCard';
import { FlightTrackerCard } from '../components/FlightTrackerCard';
import { HapticPulseCard } from '../components/HapticPulseCard';
import { MixtapeVinyl } from '../components/MixtapeVinyl';
import { ThrowbackCard } from '../components/ThrowbackCard';
import { TimezoneOverlapCard } from '../components/TimezoneOverlapCard';
import { MoodWeatherCard } from '../components/viral/MoodWeatherCard';
import { RadarHalfHeartCard } from '../components/viral/RadarHalfHeartCard';
import { RedHandedDinnerCard } from '../components/viral/RedHandedDinnerCard';
import { SplitSnapScratchCard } from '../components/viral/SplitSnapScratchCard';
import { SuitcaseCareCard } from '../components/viral/SuitcaseCareCard';
import { TelepathyStickerCard } from '../components/viral/TelepathyStickerCard';
import { WalkieTalkieCard } from '../components/viral/WalkieTalkieCard';

const FEATURE_COPY: Record<FeatureId, { kickerKey: string; titleKey: string }> =
  {
    pet: {
      kickerKey: 'play.segments.dates',
      titleKey: 'play.tiles.companion.title',
    },
    flight: {
      kickerKey: 'play.segments.trip',
      titleKey: 'play.tiles.flight.title',
    },
    timezone: {
      kickerKey: 'play.segments.trip',
      titleKey: 'play.tiles.freeTime.title',
    },
    throwback: {
      kickerKey: 'play.segments.sync',
      titleKey: 'play.tiles.onThisDay.title',
    },
    'now-playing': {
      kickerKey: 'play.segments.sync',
      titleKey: 'features.nowPlayingTitle',
    },
    haptics: {
      kickerKey: 'play.segments.sync',
      titleKey: 'play.tiles.haptics.title',
    },
    weather: {
      kickerKey: 'play.segments.sync',
      titleKey: 'play.tiles.moodWeather.title',
    },
    badges: {
      kickerKey: 'play.segments.fun',
      titleKey: 'play.tiles.badges.title',
    },
    walkie: {
      kickerKey: 'play.segments.fun',
      titleKey: 'play.tiles.walkie.title',
    },
    suitcase: {
      kickerKey: 'play.segments.fun',
      titleKey: 'play.tiles.suitcase.title',
    },
    'split-snap': {
      kickerKey: 'play.segments.fun',
      titleKey: 'play.tiles.splitSnap.title',
    },
    telepathy: {
      kickerKey: 'play.segments.fun',
      titleKey: 'play.tiles.telepathy.title',
    },
    radar: {
      kickerKey: 'play.segments.fun',
      titleKey: 'play.tiles.radar.title',
    },
  };

export function FeatureScreen() {
  const route = useRoute<RouteProp<CoupleStackParamList, 'Feature'>>();
  const { t } = useTranslation();
  const feature = route.params.feature;
  const copy = FEATURE_COPY[feature];

  return (
    <PlayFrame kicker={t(copy.kickerKey)} title={t(copy.titleKey)}>
      <FeatureBody feature={feature} />
    </PlayFrame>
  );
}

function FeatureBody({ feature }: { feature: FeatureId }) {
  if (feature === 'pet') {
    return <CompanionPetCard />;
  }
  if (feature === 'flight') {
    return <FlightTrackerCard />;
  }
  if (feature === 'timezone') {
    return <TimezoneOverlapCard />;
  }
  if (feature === 'throwback') {
    return <ThrowbackCard />;
  }
  if (feature === 'now-playing') {
    return <MixtapeVinyl />;
  }
  if (feature === 'haptics') {
    return <HapticPulseCard />;
  }
  if (feature === 'weather') {
    return <MoodWeatherCard />;
  }
  if (feature === 'badges') {
    return <RedHandedDinnerCard />;
  }
  if (feature === 'walkie') {
    return <WalkieTalkieCard />;
  }
  if (feature === 'suitcase') {
    return <SuitcaseCareCard />;
  }
  if (feature === 'split-snap') {
    return <SplitSnapScratchCard />;
  }
  if (feature === 'telepathy') {
    return <TelepathyStickerCard />;
  }
  return <RadarHalfHeartCard />;
}
