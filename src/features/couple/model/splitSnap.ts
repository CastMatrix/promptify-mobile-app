import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';
import { absoluteUrl } from '../../vinyl/api/vinylApi';

export type SplitSnapPhase = 'idle' | 'open' | 'revealed';

/**
 * The shared split-snap window as the caller sees it. Partner photos only
 * appear once the window is revealed.
 */
export interface SplitSnapView {
  phase: SplitSnapPhase;
  hasPartner: boolean;
  secondsLeft: number;
  windowEndsAt: string | null;
  youSubmitted: boolean;
  partnerSubmitted: boolean;
  yourFrontUrl: string | null;
  yourBackUrl: string | null;
  partnerFrontUrl: string | null;
  partnerBackUrl: string | null;
  startedByMe: boolean;
  partnerMissed: boolean;
  roundsPlayed: number;
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function readPhase(value: unknown): SplitSnapPhase {
  return value === 'open' || value === 'revealed' ? value : 'idle';
}

function readCount(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
    ? value
    : 0;
}

function readUrl(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0
    ? absoluteUrl(value)
    : null;
}

function readIso(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/** Tolerant parser: malformed fields fall back to the idle lobby view. */
export function readSplitSnapView(value: unknown): SplitSnapView {
  if (!isRecord(value)) {
    fail('split-snap view');
  }
  return {
    phase: readPhase(value.phase),
    hasPartner: value.hasPartner === true,
    secondsLeft: readCount(value.secondsLeft),
    windowEndsAt: readIso(value.windowEndsAt),
    youSubmitted: value.youSubmitted === true,
    partnerSubmitted: value.partnerSubmitted === true,
    yourFrontUrl: readUrl(value.yourFrontUrl),
    yourBackUrl: readUrl(value.yourBackUrl),
    partnerFrontUrl: readUrl(value.partnerFrontUrl),
    partnerBackUrl: readUrl(value.partnerBackUrl),
    startedByMe: value.startedByMe === true,
    partnerMissed: value.partnerMissed === true,
    roundsPlayed: readCount(value.roundsPlayed),
  };
}

/** Seconds left from the server deadline, floored at zero. */
export function secondsUntil(
  windowEndsAt: string | null,
  nowMs: number,
): number {
  if (!windowEndsAt) {
    return 0;
  }
  const ends = Date.parse(windowEndsAt);
  if (!Number.isFinite(ends)) {
    return 0;
  }
  return Math.max(0, Math.ceil((ends - nowMs) / 1000));
}
