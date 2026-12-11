import { usePartnerWeather } from '../../location/hooks/useLocationSharing';
import { coupleName } from '../model/googleWeather';
import {
  conditionFromGoogle,
  resolveActiveSky,
  type ResolvedSky,
} from '../model/skyCondition';
import { useCoupleStore } from '../store/useCoupleStore';

/**
 * The sky Today shows right now (preview > live partner weather > demo).
 * Shared by TodayScreen (ink colors) and MainNavigator (the full-screen
 * backdrop rendered behind the tabs). React Query dedupes the weather
 * subscription across both callers.
 */
export function useActiveSky(): ResolvedSky {
  const { data: weather } = usePartnerWeather();
  const partner = useCoupleStore(state => state.partner);
  const skies = useCoupleStore(state => state.skies);
  const previewIndex = useCoupleStore(state => state.skyPreviewIndex);

  const sky = skies[coupleName(partner)] ?? 'LIGHT_RAIN';
  const live = weather?.available ? weather : null;

  return resolveActiveSky({
    previewIndex,
    liveAvailable: live != null,
    liveCondition: live?.condition ?? null,
    liveMoonPhase: live?.moonPhase ?? null,
    mockCondition: conditionFromGoogle(sky),
  });
}
