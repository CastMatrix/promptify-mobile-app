import type {
  CoupleStackParamList,
  FeatureId,
} from '../../../app/navigation/CoupleNavigator';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { PlayFrame } from '../components/PlayFrame';
import { FlightTrackerCard } from '../components/FlightTrackerCard';
import { HapticPulseCard } from '../components/HapticPulseCard';
import { MixtapeVinyl } from '../components/MixtapeVinyl';
import { ThrowbackCard } from '../components/ThrowbackCard';
import { SplitSnapCard } from '../components/viral/SplitSnapCard';

const FEATURE_COPY: Record<FeatureId, { kickerKey: string; titleKey: string }> =
  {
    flight: {
      kickerKey: 'play.groups.trip',
      titleKey: 'play.tiles.flight.title',
    },
    throwback: {
      kickerKey: 'play.groups.live',
      titleKey: 'play.tiles.onThisDay.title',
    },
    'now-playing': {
      kickerKey: 'play.groups.live',
      titleKey: 'features.nowPlayingTitle',
    },
    haptics: {
      kickerKey: 'play.groups.live',
      titleKey: 'play.tiles.haptics.title',
    },
    'split-snap': {
      kickerKey: 'play.groups.fun',
      titleKey: 'play.tiles.splitSnap.title',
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
  if (feature === 'flight') {
    return <FlightTrackerCard />;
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
  if (feature === 'split-snap') {
    return <SplitSnapCard />;
  }
  return null;
}
