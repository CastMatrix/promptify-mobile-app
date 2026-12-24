import { useCallback, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

interface GeolocationModule {
  setRNConfiguration: (config: {
    skipPermissionRequests: boolean;
    authorizationLevel?: string;
    enableBackgroundLocationUpdates?: boolean;
  }) => void;
  requestAuthorization: (
    success: () => void,
    error: (error: GeolocationErrorShape) => void,
  ) => void;
  getCurrentPosition: (
    success: (position: {
      coords: { latitude: number; longitude: number; accuracy: number };
      timestamp: number;
    }) => void,
    error?: (error: GeolocationErrorShape) => void,
    options?: {
      enableHighAccuracy?: boolean;
      timeout?: number;
      maximumAge?: number;
    },
  ) => void;
  watchPosition: (
    success: (position: {
      coords: { latitude: number; longitude: number; accuracy: number };
      timestamp: number;
    }) => void,
    error?: (error: GeolocationErrorShape) => void,
    options?: {
      enableHighAccuracy?: boolean;
      distanceFilter?: number;
      interval?: number;
      maximumAge?: number;
    },
  ) => number;
  clearWatch: (watchID: number) => void;
}

interface GeolocationErrorShape {
  code: number;
  message: string;
  PERMISSION_DENIED: number;
}

/**
 * Loaded defensively: the native module only exists in builds made after the
 * geolocation dependency landed. Older installs keep running (sharing simply
 * stays off) instead of crashing on a missing TurboModule.
 */
let geolocation: GeolocationModule | null = null;
try {
  geolocation = require('@react-native-community/geolocation')
    .default as GeolocationModule;
} catch {
  geolocation = null;
}

import { useFeature } from '../../../core/features/featureFlags';
import { logger } from '../../../core/logging/logger';
import { realtimeClient } from '../../../core/realtime/socketClient';
import {
  fetchDistanceView,
  fetchMyWeather,
  fetchPartnerWeather,
  reportLocation,
  stopLocationSharing,
} from '../api/locationApi';
import { shouldSendFix, type SentFix } from '../model/geo';
import { readDistanceView } from '../model/locationParse';
import type { CoordinateFix, DistanceView } from '../model/types';
import { useLocationSharingStore } from '../store/locationStore';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';

export const locationKeys = {
  distance: ['location', 'distance'] as const,
};

export const LOCATION_UPDATE_EVENT = 'location:update';
export const LOCATION_STOP_EVENT = 'location:stop';
export const DISTANCE_UPDATE_EVENT = 'partner:distance:update';

let configured = false;

function configureGeolocation(): void {
  if (configured || !geolocation) {
    return;
  }
  configured = true;
  try {
    geolocation.setRNConfiguration({
      skipPermissionRequests: false,
      authorizationLevel: 'whenInUse',
      enableBackgroundLocationUpdates: false,
    });
  } catch (error) {
    logger.warn('Location configuration failed', {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/** False on builds predating the geolocation native module. */
export function isLocationAvailable(): boolean {
  return geolocation !== null;
}

/** One foreground fix. Does not start watching or background updates. */
export function readCurrentFix(): Promise<{
  latitude: number;
  longitude: number;
} | null> {
  if (!geolocation) {
    return Promise.resolve(null);
  }
  configureGeolocation();
  return new Promise(resolve => {
    geolocation?.getCurrentPosition(
      position =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 12_000, maximumAge: 60_000 },
    );
  });
}

/** Asks for foreground location access; resolves false when the user declines. */
export function requestLocationPermission(): Promise<boolean> {
  if (!geolocation) {
    return Promise.resolve(false);
  }
  configureGeolocation();
  return new Promise(resolve => {
    geolocation?.requestAuthorization(
      () => resolve(true),
      () => resolve(false),
    );
  });
}

/**
 * Stops sharing everywhere: the socket event when connected (instant), the
 * REST delete otherwise. Either way the server drops the stored fix and the
 * partner stops seeing a distance.
 */
export async function sendStopSharing(): Promise<void> {
  if (realtimeClient.isConnected()) {
    await realtimeClient.request<DistanceView>(LOCATION_STOP_EVENT);
    return;
  }
  await stopLocationSharing();
}

export function usePartnerWeather() {
  const enabled = useFeature('locationSharing');
  return useQuery({
    queryKey: ['location', 'partner-weather'] as const,
    queryFn: fetchPartnerWeather,
    enabled,
    staleTime: 10 * 60_000,
    retry: false,
    refetchInterval: query =>
      query.state.data?.available ? 15 * 60_000 : false,
  });
}

/**
 * The caller's own weather, fetched only while this phone shares its
 * location — when sharing is off there is no fix to read on the server.
 */
export function useMyWeather() {
  const enabled = useFeature('locationSharing');
  const sharingEnabled = useLocationSharingStore(state => state.sharingEnabled);
  return useQuery({
    queryKey: ['location', 'my-weather'] as const,
    queryFn: fetchMyWeather,
    enabled: enabled && sharingEnabled,
    staleTime: 10 * 60_000,
    retry: false,
    refetchInterval: query =>
      query.state.data?.available ? 15 * 60_000 : false,
  });
}

export function useDistanceView() {
  const enabled = useFeature('locationSharing');
  return useQuery({
    queryKey: locationKeys.distance,
    queryFn: fetchDistanceView,
    enabled,
    staleTime: 30_000,
    retry: false,
  });
}

/**
 * Keeps the server's latest fix while the user opts in: watches the GPS,
 * sends adaptively (moving phones often, stationary ones rarely), listens
 * for partner distance pushes into the shared cache, and re-sends the newest
 * fix after every reconnect. Mounted once at the couple navigator level.
 */
export function useLocationSharing(): void {
  const enabled = useFeature('locationSharing');
  const sharingEnabled = useLocationSharingStore(state => state.sharingEnabled);
  const setSharingEnabled = useLocationSharingStore(
    state => state.setSharingEnabled,
  );
  const permissionAsked = useLocationSharingStore(
    state => state.permissionAsked,
  );
  const setPermissionAsked = useLocationSharingStore(
    state => state.setPermissionAsked,
  );
  const setPermissionGranted = useLocationSharingStore(
    state => state.setPermissionGranted,
  );
  const { home } = usePartnerHome();
  const linked = home.data?.status === 'linked';
  const client = useQueryClient();
  const lastSentRef = useRef<SentFix | null>(null);
  const lastFixRef = useRef<CoordinateFix | null>(null);
  const sendingRef = useRef(false);

  const sendFix = useCallback(
    async (fix: CoordinateFix, force: boolean = false): Promise<void> => {
      if (sendingRef.current) {
        return;
      }
      const now = Date.now();
      if (!force && !shouldSendFix(lastSentRef.current, fix, now)) {
        return;
      }
      sendingRef.current = true;
      lastSentRef.current = {
        latitude: fix.latitude,
        longitude: fix.longitude,
        sentAtMs: now,
      };
      try {
        const view = realtimeClient.isConnected()
          ? await realtimeClient.request<DistanceView>(LOCATION_UPDATE_EVENT, {
              latitude: fix.latitude,
              longitude: fix.longitude,
              ...(fix.accuracyMeters != null
                ? { accuracy: fix.accuracyMeters }
                : {}),
              timestamp: new Date().toISOString(),
            })
          : await reportLocation(fix);
        const stored = (view as { stored?: unknown }).stored;
        if (stored === false) {
          logger.warn('Location fix was not stored by the server', {
            reason: String((view as { reason?: unknown }).reason ?? 'unknown'),
            accuracyMeters: fix.accuracyMeters,
          });
        }
        client.setQueryData<DistanceView>(
          locationKeys.distance,
          readDistanceView(view),
        );
      } catch (error) {
        logger.warn('Location update could not be sent', {
          error: error instanceof Error ? error.message : String(error),
        });
        // Let the next GPS tick retry instead of waiting out the send rules.
        lastSentRef.current = null;
      } finally {
        sendingRef.current = false;
      }
    },
    [client],
  );

  useEffect(() => {
    const offDistance = realtimeClient.on(DISTANCE_UPDATE_EVENT, payload => {
      try {
        const previous = client.getQueryData<DistanceView>(
          locationKeys.distance,
        );
        const next = readDistanceView(payload);
        client.setQueryData<DistanceView>(locationKeys.distance, next);
        // A sharing flip changes which sky Today can show; refetch both
        // weathers so the card follows without waiting out the stale time.
        if (
          previous &&
          (previous.sharing !== next.sharing ||
            previous.partnerSharing !== next.partnerSharing)
        ) {
          void client.invalidateQueries({
            queryKey: ['location', 'partner-weather'],
          });
          void client.invalidateQueries({
            queryKey: ['location', 'my-weather'],
          });
        }
      } catch {
        // Keep the last good view until the next push or fetch.
      }
    });
    const offConnect = realtimeClient.onConnect(() => {
      const fix = lastFixRef.current;
      if (fix && linked && useLocationSharingStore.getState().sharingEnabled) {
        void sendFix(fix, true);
      }
    });
    return () => {
      offDistance();
      offConnect();
    };
  }, [client, sendFix, linked]);

  // Entry prompt: the first time the linked app opens, ask for location
  // access once and remember the answer. Granted turns sharing on right
  // away; declined keeps it off until the user flips the Settings switch
  // (which then guides them to system Settings if the OS stays silent).
  useEffect(() => {
    if (!enabled || !linked || permissionAsked) {
      return;
    }
    let cancelled = false;
    void requestLocationPermission().then(granted => {
      if (cancelled) {
        return;
      }
      setPermissionAsked(true);
      setPermissionGranted(granted);
      if (granted) {
        setSharingEnabled(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    enabled,
    linked,
    permissionAsked,
    setPermissionAsked,
    setPermissionGranted,
    setSharingEnabled,
  ]);

  useEffect(() => {
    if (!enabled || !sharingEnabled || !linked) {
      return;
    }
    const geo = geolocation;
    if (!geo) {
      logger.warn(
        'Location native module unavailable in this build; sharing stays off',
      );
      return;
    }
    configureGeolocation();
    let cancelled = false;
    let watchId: number | null = null;

    const stopForPermission = (message: string) => {
      logger.warn(message);
      void sendStopSharing().catch(() => undefined);
      setSharingEnabled(false);
      setPermissionGranted(false);
      setPermissionAsked(true);
    };

    const handlePosition = (position: {
      coords: { latitude: number; longitude: number; accuracy: number };
    }) => {
      if (!useLocationSharingStore.getState().permissionGranted) {
        setPermissionGranted(true);
      }
      const fix: CoordinateFix = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracyMeters: Number.isFinite(position.coords.accuracy)
          ? position.coords.accuracy
          : null,
      };
      lastFixRef.current = fix;
      void sendFix(fix);
    };

    geo.requestAuthorization(
      () => {
        if (cancelled) {
          return;
        }
        // Seed with a fast network fix first: indoors the high-accuracy GPS
        // watch below can take minutes to lock, and the distance would sit
        // on "Locating…" until it does. The watch refines it from there.
        geo.getCurrentPosition(
          handlePosition,
          error => {
            if (error.code === error.PERMISSION_DENIED) {
              stopForPermission('Location permission was revoked');
            }
            // Other seed failures are fine: the GPS watch is still coming.
          },
          { enableHighAccuracy: false, timeout: 20_000, maximumAge: 120_000 },
        );
        watchId = geo.watchPosition(
          handlePosition,
          error => {
            if (error.code === error.PERMISSION_DENIED) {
              stopForPermission('Location permission was revoked');
            } else {
              logger.warn('Location watch error', {
                code: error.code,
                message: error.message,
              });
            }
          },
          {
            enableHighAccuracy: true,
            distanceFilter: 10,
            interval: 10_000,
            maximumAge: 10_000,
          },
        );
      },
      () => stopForPermission('Location permission was declined'),
    );

    return () => {
      cancelled = true;
      if (watchId !== null) {
        geo.clearWatch(watchId);
      }
    };
  }, [
    enabled,
    sharingEnabled,
    linked,
    sendFix,
    setSharingEnabled,
    setPermissionAsked,
    setPermissionGranted,
  ]);
}
