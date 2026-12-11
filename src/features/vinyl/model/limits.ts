import {
  useFeatureFlagStore,
  type VinylLimits,
} from '../../../core/features/featureFlags';

export const DEFAULT_LIMITS: VinylLimits = {
  maxTracksPerSide: 4,
  maxRecordsPerHome: 8,
  maxTrackDurationMs: 10 * 60 * 1000,
  maxAudioBytes: 25 * 1024 * 1024,
  maxImageBytes: 8 * 1024 * 1024,
};

export function useVinylLimits(): VinylLimits {
  return useFeatureFlagStore(state => state.vinyl) ?? DEFAULT_LIMITS;
}

export const LABEL_COLORS = [
  '#C2410C',
  '#BE185D',
  '#7C3AED',
  '#1D4ED8',
  '#0F766E',
  '#A16207',
  '#3F3F46',
] as const;
