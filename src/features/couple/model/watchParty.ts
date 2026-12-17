import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';

/** Streaming services a couple can pick for a watch party night. */
export const WATCH_PLATFORMS = [
  'Netflix',
  'JioHotstar',
  'YouTube',
  'Prime',
] as const;

export type WatchPlatformName = (typeof WATCH_PLATFORMS)[number];

export type WatchPartyPhase = 'idle' | 'counting' | 'playing';

const DEFAULT_COUNTDOWN_MS = 3000;

/** The shared watch-party session as the caller sees it; ready flags are viewer-relative. */
export interface WatchPartyView {
  platform: WatchPlatformName;
  title: string;
  phase: WatchPartyPhase;
  startsAt: string | null;
  countdownMs: number;
  youReady: boolean;
  partnerReady: boolean;
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function readPlatform(value: unknown): WatchPlatformName {
  return typeof value === 'string' &&
    (WATCH_PLATFORMS as readonly string[]).includes(value)
    ? (value as WatchPlatformName)
    : 'Netflix';
}

function readPhase(value: unknown): WatchPartyPhase {
  return value === 'counting' || value === 'playing' ? value : 'idle';
}

function readStartsAt(value: unknown): string | null {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
    ? value
    : null;
}

function readCountdownMs(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : DEFAULT_COUNTDOWN_MS;
}

/** Tolerant parser: unknown fields fall back to the idle Netflix session. */
export function readWatchPartyView(value: unknown): WatchPartyView {
  if (!isRecord(value)) {
    fail('watch party view');
  }
  return {
    platform: readPlatform(value.platform),
    title: typeof value.title === 'string' ? value.title : '',
    phase: readPhase(value.phase),
    startsAt: readStartsAt(value.startsAt),
    countdownMs: readCountdownMs(value.countdownMs),
    youReady: value.youReady === true,
    partnerReady: value.partnerReady === true,
  };
}
