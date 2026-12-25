import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';
import { absoluteUrl } from '../../vinyl/api/vinylApi';

export type SplitSnapPhase = 'idle' | 'open' | 'revealed';
export type SplitSnapCamera = 'front' | 'back';

export const SPLIT_SNAP_THEMES = [
  'smile',
  'currentView',
  'eating',
  'remindsUs',
  'sky',
  'hands',
  'morning',
  'togetherThing',
] as const;

export type SplitSnapThemeId = (typeof SPLIT_SNAP_THEMES)[number];

/**
 * The shared split-snap round as the caller sees it. The partner photo
 * only appears once both people have posted.
 */
export interface SplitSnapView {
  phase: SplitSnapPhase;
  hasPartner: boolean;
  themeId: SplitSnapThemeId;
  challengeDate: string;
  youSubmitted: boolean;
  partnerSubmitted: boolean;
  yourPhotoUrl: string | null;
  yourCamera: SplitSnapCamera | null;
  partnerPhotoUrl: string | null;
  partnerCamera: SplitSnapCamera | null;
  startedByMe: boolean;
  roundsPlayed: number;
  latestMemoryId: string | null;
  latestFavorited: boolean;
  vaultCount: number;
}

export interface SplitSnapMemoryView {
  id: string;
  themeId: SplitSnapThemeId;
  challengeDate: string;
  revealedAt: string;
  yourPhotoUrl: string | null;
  yourCamera: SplitSnapCamera;
  partnerPhotoUrl: string | null;
  partnerCamera: SplitSnapCamera;
  favorited: boolean;
  anniversary: boolean;
}

export interface SplitSnapTimelineView {
  items: SplitSnapMemoryView[];
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function readPhase(value: unknown): SplitSnapPhase {
  return value === 'open' || value === 'revealed' ? value : 'idle';
}

function readTheme(value: unknown): SplitSnapThemeId {
  return typeof value === 'string' &&
    (SPLIT_SNAP_THEMES as readonly string[]).includes(value)
    ? (value as SplitSnapThemeId)
    : 'smile';
}

function readCamera(value: unknown): SplitSnapCamera | null {
  return value === 'front' || value === 'back' ? value : null;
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

function readText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Tolerant parser: malformed fields fall back to the idle lobby view. */
export function readSplitSnapView(value: unknown): SplitSnapView {
  if (!isRecord(value)) {
    fail('split-snap view');
  }
  return {
    phase: readPhase(value.phase),
    hasPartner: value.hasPartner === true,
    themeId: readTheme(value.themeId),
    challengeDate: readText(value.challengeDate),
    youSubmitted: value.youSubmitted === true,
    partnerSubmitted: value.partnerSubmitted === true,
    yourPhotoUrl: readUrl(value.yourPhotoUrl),
    yourCamera: readCamera(value.yourCamera),
    partnerPhotoUrl: readUrl(value.partnerPhotoUrl),
    partnerCamera: readCamera(value.partnerCamera),
    startedByMe: value.startedByMe === true,
    roundsPlayed: readCount(value.roundsPlayed),
    latestMemoryId:
      typeof value.latestMemoryId === 'string' ? value.latestMemoryId : null,
    latestFavorited: value.latestFavorited === true,
    vaultCount: readCount(value.vaultCount),
  };
}

export function readSplitSnapMemory(value: unknown): SplitSnapMemoryView {
  if (!isRecord(value) || typeof value.id !== 'string') {
    fail('split-snap memory');
  }
  return {
    id: value.id,
    themeId: readTheme(value.themeId),
    challengeDate: readText(value.challengeDate),
    revealedAt: readText(value.revealedAt),
    yourPhotoUrl: readUrl(value.yourPhotoUrl),
    yourCamera: readCamera(value.yourCamera) ?? 'back',
    partnerPhotoUrl: readUrl(value.partnerPhotoUrl),
    partnerCamera: readCamera(value.partnerCamera) ?? 'back',
    favorited: value.favorited === true,
    anniversary: value.anniversary === true,
  };
}

export function readSplitSnapTimeline(value: unknown): SplitSnapTimelineView {
  if (!isRecord(value) || !Array.isArray(value.items)) {
    fail('split-snap timeline');
  }
  return { items: value.items.map(readSplitSnapMemory) };
}

/** Monday-start week key used to group the shared timeline. */
export function splitSnapWeekKey(challengeDate: string): string {
  const date = new Date(`${challengeDate}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime())) {
    return challengeDate;
  }
  const day = date.getUTCDay();
  const offset = day === 0 ? 6 : day - 1;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}
