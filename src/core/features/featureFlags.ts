import { AppState } from 'react-native';
import { create } from 'zustand';

import { apiClient } from '../api/apiClient';
import { apiContract } from '../api/contracts/endpoints';
import { isRecord, readSuccessData } from '../api/envelope';
import { logger } from '../logging/logger';
import { localStorage } from '../storage/localStorage';
import { StorageKeys } from '../storage/storageKeys';

export interface FeatureFlags {
  spotify: boolean;
  vinylRecords: boolean;
  listenTogether: boolean;
  locationSharing: boolean;
  batteryTogether: boolean;
  walkieTalkie: boolean;
  coupleTrivia: boolean;
  telepathy: boolean;
  scratchOff: boolean;
  splitSnap: boolean;
  coDraw: boolean;
  wishlist: boolean;
  memoryMap: boolean;
}

export type FeatureName = keyof FeatureFlags;

export interface VinylLimits {
  maxTracksPerSide: number;
  maxRecordsPerHome: number;
  maxTrackDurationMs: number;
  maxAudioBytes: number;
  maxImageBytes: number;
}

export interface RemoteAppConfig {
  features: FeatureFlags;
  realtimePath: string;
  vinyl: VinylLimits | null;
}

/** Everything stays off until the server says otherwise, so no disabled API is ever called. */
export const DISABLED_CONFIG: RemoteAppConfig = {
  features: {
    spotify: false,
    vinylRecords: false,
    listenTogether: false,
    locationSharing: false,
    batteryTogether: false,
    walkieTalkie: false,
    coupleTrivia: false,
    telepathy: false,
    scratchOff: false,
    splitSnap: false,
    coDraw: false,
    wishlist: false,
    memoryMap: false,
  },
  realtimePath: '/socket.io',
  vinyl: null,
};

const CONFIG_TIMEOUT_MS = 4000;

function flag(value: unknown): boolean {
  return value === true;
}

function positive(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : fallback;
}

export function readAppConfig(value: unknown): RemoteAppConfig {
  if (!isRecord(value) || !isRecord(value.features)) {
    return DISABLED_CONFIG;
  }
  const features: FeatureFlags = {
    spotify: flag(value.features.spotify),
    vinylRecords: flag(value.features.vinylRecords),
    listenTogether:
      flag(value.features.vinylRecords) && flag(value.features.listenTogether),
    locationSharing: flag(value.features.locationSharing),
    batteryTogether: flag(value.features.batteryTogether),
    walkieTalkie: flag(value.features.walkieTalkie),
    coupleTrivia: flag(value.features.coupleTrivia),
    telepathy: flag(value.features.telepathy),
    scratchOff: flag(value.features.scratchOff),
    splitSnap: flag(value.features.splitSnap),
    coDraw: flag(value.features.coDraw),
    wishlist: flag(value.features.wishlist),
    memoryMap: flag(value.features.memoryMap),
  };
  const realtime = isRecord(value.realtime) ? value.realtime : {};
  const realtimePath =
    typeof realtime.path === 'string' && realtime.path.startsWith('/')
      ? realtime.path
      : DISABLED_CONFIG.realtimePath;
  const vinyl =
    features.vinylRecords && isRecord(value.vinyl)
      ? {
          maxTracksPerSide: positive(value.vinyl.maxTracksPerSide, 4),
          maxRecordsPerHome: positive(value.vinyl.maxRecordsPerHome, 8),
          maxTrackDurationMs: positive(value.vinyl.maxTrackDurationMs, 600_000),
          maxAudioBytes: positive(value.vinyl.maxAudioBytes, 25 * 1024 * 1024),
          maxImageBytes: positive(value.vinyl.maxImageBytes, 8 * 1024 * 1024),
        }
      : null;
  return { features, realtimePath, vinyl };
}

function cachedConfig(): RemoteAppConfig {
  const raw = localStorage.getString(StorageKeys.appConfig);
  if (!raw) {
    return DISABLED_CONFIG;
  }
  try {
    return readAppConfig(JSON.parse(raw));
  } catch {
    return DISABLED_CONFIG;
  }
}

interface FeatureFlagState extends RemoteAppConfig {
  loaded: boolean;
  refresh: () => Promise<void>;
}

/**
 * Feature switches come from GET /app-config. The last answer is cached so a cold
 * start offline keeps the same features; a fresh answer always wins.
 */
export const useFeatureFlagStore = create<FeatureFlagState>(set => ({
  ...cachedConfig(),
  loaded: false,
  refresh: async () => {
    try {
      const response = await apiClient.get(apiContract.appConfig.get.path, {
        timeout: CONFIG_TIMEOUT_MS,
      });
      const data = readSuccessData(response.data);
      const config = readAppConfig(data);
      localStorage.setString(
        StorageKeys.appConfig,
        JSON.stringify({
          features: config.features,
          realtime: { path: config.realtimePath },
          vinyl: config.vinyl,
        }),
      );
      set({ ...config, loaded: true });
    } catch (error) {
      logger.warn('App config is unavailable. Keeping the last known flags.', {
        error: error instanceof Error ? error.message : String(error),
      });
      set({ loaded: true });
    }
  },
}));

export function isFeatureEnabled(name: FeatureName): boolean {
  return useFeatureFlagStore.getState().features[name];
}

export function useFeature(name: FeatureName): boolean {
  return useFeatureFlagStore(state => state.features[name]);
}

export function refreshFeatureFlags(): Promise<void> {
  return useFeatureFlagStore.getState().refresh();
}

let appStateSubscription: { remove: () => void } | null = null;

/** Re-reads flags whenever the app returns to the foreground. */
export function startFeatureFlagSync(): void {
  if (appStateSubscription) {
    return;
  }
  appStateSubscription = AppState.addEventListener('change', state => {
    if (state === 'active') {
      refreshFeatureFlags().catch(() => undefined);
    }
  });
}
