import type { CoordinateFix } from './types';

export interface SentFix {
  latitude: number;
  longitude: number;
  sentAtMs: number;
}

const EARTH_RADIUS_METERS = 6_371_000;

export function haversineMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;
  const dLat = toRadians(b.latitude - a.latitude);
  const dLng = toRadians(b.longitude - a.longitude);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRadians(a.latitude)) *
      Math.cos(toRadians(b.latitude)) *
      sinLng *
      sinLng;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Adaptive sending: a moving phone reports every 30–60 seconds, a stationary
 * one only heartbeats every 15 minutes. The server applies its own noise
 * floor on top, so these are efficiency rules, not correctness rules.
 */
export const SEND_RULES = {
  movingMeters: 100,
  movingMinIntervalMs: 30_000,
  slowMeters: 50,
  slowMinIntervalMs: 60_000,
  heartbeatMs: 15 * 60_000,
} as const;

export function shouldSendFix(
  last: SentFix | null,
  fix: CoordinateFix,
  nowMs: number,
): boolean {
  if (!last) {
    return true;
  }
  const elapsed = nowMs - last.sentAtMs;
  if (elapsed >= SEND_RULES.heartbeatMs) {
    return true;
  }
  const moved = haversineMeters(last, fix);
  if (
    moved >= SEND_RULES.movingMeters &&
    elapsed >= SEND_RULES.movingMinIntervalMs
  ) {
    return true;
  }
  return (
    moved >= SEND_RULES.slowMeters && elapsed >= SEND_RULES.slowMinIntervalMs
  );
}

export function formatDistanceKm(distanceKm: number): string {
  if (distanceKm < 1) {
    return 'Under 1 km apart';
  }
  const rounded = Math.round(distanceKm * 10) / 10;
  const text = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
  return `${text} km apart`;
}

/** Partner fixes older than this are shown as last known instead of live. */
export const STALE_MS = 30 * 60_000;

export function isStaleLocation(
  lastUpdatedAtIso: string | null,
  nowMs: number,
): boolean {
  if (!lastUpdatedAtIso) {
    return false;
  }
  const time = Date.parse(lastUpdatedAtIso);
  return Number.isFinite(time) && nowMs - time > STALE_MS;
}

export function lastUpdatedLabel(
  lastUpdatedAtIso: string | null,
  nowMs: number,
): string | null {
  if (!lastUpdatedAtIso) {
    return null;
  }
  const time = Date.parse(lastUpdatedAtIso);
  if (!Number.isFinite(time)) {
    return null;
  }
  const minutes = Math.floor(Math.max(0, nowMs - time) / 60_000);
  if (minutes < 1) {
    return 'just now';
  }
  if (minutes < 60) {
    return `${minutes} min ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return hours === 1 ? '1 hr ago' : `${hours} hr ago`;
  }
  const days = Math.floor(hours / 24);
  return days === 1 ? '1 day ago' : `${days} days ago`;
}
