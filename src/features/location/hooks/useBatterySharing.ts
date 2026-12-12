import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useFeature } from '../../../core/features/featureFlags';
import { logger } from '../../../core/logging/logger';
import { realtimeClient } from '../../../core/realtime/socketClient';
import { fetchBatteryView, reportBattery } from '../api/locationApi';
import { readBatteryShare, readBatteryView } from '../model/locationParse';
import type { BatteryShare, BatteryView } from '../model/types';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';

type DeviceInfoModule = typeof import('react-native-device-info').default;

/**
 * Loaded defensively like geolocation: builds predating the device-info
 * native module keep running with battery sharing simply staying off.
 */
let deviceInfo: DeviceInfoModule | null = null;
try {
  const mod: Record<string, unknown> = require('react-native-device-info');
  deviceInfo = (mod.default ?? mod) as DeviceInfoModule;
} catch {
  deviceInfo = null;
}

export const batteryKeys = {
  view: ['location', 'battery'] as const,
};

export const BATTERY_UPDATE_EVENT = 'battery:update';
export const BATTERY_VIEW_EVENT = 'partner:battery:update';

/** Foreground poll cadence; sends happen on change, plus a heartbeat keep-alive. */
const POLL_MS = 30_000;

/** Even with an unchanged reading, check in this often so the timestamp stays honest. */
const HEARTBEAT_MS = 5 * 60_000;

interface BatteryReading {
  level: number;
  isCharging: boolean;
}

function toReading(
  level01: number | undefined,
  batteryState: string | undefined,
): BatteryReading | null {
  if (level01 == null || !Number.isFinite(level01)) {
    return null;
  }
  return {
    level: Math.max(0, Math.min(100, Math.round(level01 * 100))),
    isCharging: batteryState === 'charging' || batteryState === 'full',
  };
}

export function useBatteryView() {
  const enabled = useFeature('batteryTogether');
  return useQuery({
    queryKey: batteryKeys.view,
    queryFn: fetchBatteryView,
    enabled,
    staleTime: 30_000,
    retry: false,
  });
}

/**
 * Reports this phone's battery to the shared home and keeps the battery
 * view cache fresh from partner pushes. Foreground best-effort: readings
 * are polled while the app is active, sent on change, on return to
 * foreground, and as a five-minute heartbeat so the card's timestamp always
 * proves how fresh the last check-in is;
 * nothing here pretends to update while the app is backgrounded.
 */
export function useBatteryReporting(): void {
  const enabled = useFeature('batteryTogether');
  const { home } = usePartnerHome();
  const linked = home.data?.status === 'linked';
  const client = useQueryClient();
  const lastSentRef = useRef<BatteryReading | null>(null);
  const lastSentAtRef = useRef(0);
  const latestRef = useRef<BatteryReading | null>(null);

  const sendReading = useCallback(
    async (reading: BatteryReading, force = false): Promise<void> => {
      const last = lastSentRef.current;
      const unchanged =
        !!last &&
        last.level === reading.level &&
        last.isCharging === reading.isCharging;
      const heartbeatDue = Date.now() - lastSentAtRef.current >= HEARTBEAT_MS;
      if (unchanged && !force && !heartbeatDue) {
        return;
      }
      lastSentRef.current = reading;
      lastSentAtRef.current = Date.now();
      latestRef.current = reading;
      try {
        const share = realtimeClient.isConnected()
          ? await realtimeClient.request<BatteryShare>(BATTERY_UPDATE_EVENT, {
              level: reading.level,
              isCharging: reading.isCharging,
            })
          : await reportBattery(reading.level, reading.isCharging);
        const parsed = readBatteryShare(share);
        if (parsed) {
          client.setQueryData<BatteryView>(batteryKeys.view, current =>
            current ? { ...current, yours: parsed } : current,
          );
        }
      } catch (error) {
        // Let the next poll retry instead of waiting out the dedupe.
        lastSentRef.current = null;
        lastSentAtRef.current = 0;
        logger.warn('Battery update could not be sent', {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    },
    [client],
  );

  const readOnce = useCallback(
    async (force = false): Promise<void> => {
      if (!deviceInfo) {
        return;
      }
      try {
        const state = await deviceInfo.getPowerState();
        const reading = toReading(state.batteryLevel, state.batteryState);
        if (reading) {
          void sendReading(reading, force);
        }
      } catch {
        // Best-effort: the next poll tries again.
      }
    },
    [sendReading],
  );

  // Partner pushes land directly in the shared cache.
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const offView = realtimeClient.on(BATTERY_VIEW_EVENT, payload => {
      try {
        client.setQueryData<BatteryView>(
          batteryKeys.view,
          readBatteryView(payload),
        );
      } catch {
        // Keep the last good view until the next push or fetch.
      }
    });
    const offConnect = realtimeClient.onConnect(() => {
      const reading = latestRef.current;
      if (reading) {
        void sendReading(reading, true);
      }
    });
    return () => {
      offView();
      offConnect();
    };
  }, [client, enabled, sendReading]);

  useEffect(() => {
    if (!enabled || !linked || !deviceInfo) {
      return;
    }
    void readOnce();
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        void readOnce();
      }
    }, POLL_MS);
    const subscription = AppState.addEventListener('change', next => {
      if (next === 'active') {
        void readOnce(true);
      }
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [enabled, linked, readOnce]);
}
