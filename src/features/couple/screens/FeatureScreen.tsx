import type {
  CoupleStackParamList,
  FeatureId,
} from '../../../app/navigation/CoupleNavigator';
import { useRoute, type RouteProp } from '@react-navigation/native';

import { PlayFrame } from '../components/PlayFrame';
import { CompanionPetCard } from '../components/CompanionPetCard';
import { FlightTrackerCard } from '../components/FlightTrackerCard';
import { HapticPulseCard } from '../components/HapticPulseCard';
import { NowPlayingWidgetCard } from '../components/NowPlayingWidgetCard';
import { ThrowbackCard } from '../components/ThrowbackCard';
import { TimezoneOverlapCard } from '../components/TimezoneOverlapCard';
import { MoodWeatherCard } from '../components/viral/MoodWeatherCard';
import { RadarHalfHeartCard } from '../components/viral/RadarHalfHeartCard';
import { RedHandedDinnerCard } from '../components/viral/RedHandedDinnerCard';
import { SplitSnapScratchCard } from '../components/viral/SplitSnapScratchCard';
import { SuitcaseCareCard } from '../components/viral/SuitcaseCareCard';
import { TelepathyStickerCard } from '../components/viral/TelepathyStickerCard';
import { WalkieTalkieCard } from '../components/viral/WalkieTalkieCard';

const FEATURE_COPY: Record<FeatureId, { kicker: string; title: string }> = {
  pet: { kicker: 'Dates', title: 'Companion' },
  flight: { kicker: 'Trip', title: 'Flight' },
  timezone: { kicker: 'Trip', title: 'Free time' },
  throwback: { kicker: 'Sync', title: 'On this day' },
  'now-playing': { kicker: 'Sync', title: 'Now playing' },
  haptics: { kicker: 'Sync', title: 'Haptics' },
  weather: { kicker: 'Sync', title: 'Mood weather' },
  badges: { kicker: 'Fun', title: 'Badges & dinner' },
  walkie: { kicker: 'Fun', title: 'Walkie-talkie' },
  suitcase: { kicker: 'Fun', title: 'Suitcase & care' },
  'split-snap': { kicker: 'Fun', title: 'Split-snap' },
  telepathy: { kicker: 'Fun', title: 'Telepathy' },
  radar: { kicker: 'Fun', title: 'Radar' },
};

export function FeatureScreen() {
  const route = useRoute<RouteProp<CoupleStackParamList, 'Feature'>>();
  const feature = route.params.feature;
  const copy = FEATURE_COPY[feature];

  return (
    <PlayFrame kicker={copy.kicker} title={copy.title}>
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
    return <NowPlayingWidgetCard />;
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
