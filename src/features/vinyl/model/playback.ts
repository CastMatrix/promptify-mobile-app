import type {
  PlaybackCommand,
  PlaybackState,
  VinylRecord,
  VinylSide,
  VinylTrack,
} from './types';

/** Tonearm travel: 0 is the rest, ON_RECORD is the outer groove, 1 is the label. */
export const ON_RECORD = 0.72;
export const LIFT_BELOW = 0.6;

export function allTracks(record: VinylRecord): VinylTrack[] {
  return [...record.sides.A, ...record.sides.B];
}

export function findTrack(
  record: VinylRecord,
  trackId: string | null,
): VinylTrack | null {
  if (!trackId) {
    return null;
  }
  return allTracks(record).find(track => track.id === trackId) ?? null;
}

export function firstTrackOn(
  record: VinylRecord,
  side: VinylSide,
): VinylTrack | null {
  return record.sides[side][0] ?? null;
}

export function nextTrackOnSide(
  record: VinylRecord,
  trackId: string,
): VinylTrack | null {
  const track = findTrack(record, trackId);
  if (!track) {
    return null;
  }
  const list = record.sides[track.side];
  const index = list.findIndex(item => item.id === trackId);
  return list[index + 1] ?? null;
}

/** The record ends after the last track of side B, or side A when B is empty. */
export function isFinalTrack(record: VinylRecord, trackId: string): boolean {
  const lastSide = record.sides.B.length > 0 ? record.sides.B : record.sides.A;
  return lastSide[lastSide.length - 1]?.id === trackId;
}

export type TrackEndAdvance =
  | { kind: 'next-track'; track: VinylTrack }
  | { kind: 'flip-side'; side: VinylSide; track: VinylTrack }
  | { kind: 'finished' };

/**
 * What should happen when `trackId` finishes: continue with the next
 * track on the same side, flip to the other side and keep playing so
 * the whole record plays through, or finish the record. Null when the
 * track is not on this record.
 */
export function advanceAfterTrack(
  record: VinylRecord,
  trackId: string,
): TrackEndAdvance | null {
  const track = findTrack(record, trackId);
  if (!track) {
    return null;
  }
  const next = nextTrackOnSide(record, track.id);
  if (next) {
    return { kind: 'next-track', track: next };
  }
  if (isFinalTrack(record, track.id)) {
    return { kind: 'finished' };
  }
  const otherSide: VinylSide = track.side === 'A' ? 'B' : 'A';
  const first = firstTrackOn(record, otherSide);
  return first
    ? { kind: 'flip-side', side: otherSide, track: first }
    : { kind: 'finished' };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function livePosition(
  state: PlaybackState,
  serverNowMs: number,
  durationMs: number,
): number {
  if (state.status !== 'playing') {
    return clamp(state.positionMs, 0, durationMs);
  }
  const elapsed = Math.max(0, serverNowMs - state.startedAt);
  return clamp(state.positionMs + elapsed, 0, durationMs);
}

export function armForPosition(positionMs: number, durationMs: number): number {
  if (durationMs <= 0) {
    return ON_RECORD;
  }
  const progress = Math.min(1, Math.max(0, positionMs / durationMs));
  return ON_RECORD + (1 - ON_RECORD) * progress;
}

export function positionForArm(arm: number, durationMs: number): number {
  const progress =
    (Math.min(1, Math.max(ON_RECORD, arm)) - ON_RECORD) / (1 - ON_RECORD);
  return Math.round(progress * durationMs);
}

/**
 * Mirrors the server's reducer so a local action shows immediately. The server's
 * answer then replaces this state.
 */
export function applyCommand(
  previous: PlaybackState | null,
  command: PlaybackCommand,
  record: VinylRecord,
  serverNowMs: number,
  userId: string | null,
): PlaybackState | null {
  const base = {
    recordId: command.recordId,
    startedAt: serverNowMs,
    revision: previous?.revision ?? 0,
    updatedBy: userId,
  };
  if (command.type === 'play') {
    const track = findTrack(record, command.trackId);
    if (!track) {
      return previous;
    }
    return {
      ...base,
      side: track.side,
      trackId: track.id,
      status: 'playing',
      positionMs: clamp(command.positionMs, 0, track.durationMs),
    };
  }
  if (!previous || previous.recordId !== command.recordId) {
    return previous;
  }
  const duration = findTrack(record, previous.trackId)?.durationMs ?? 0;
  const position = livePosition(previous, serverNowMs, duration);
  switch (command.type) {
    case 'pause':
      return {
        ...previous,
        ...base,
        status: previous.status === 'stopped' ? 'stopped' : 'paused',
        positionMs: position,
      };
    case 'resume':
      return {
        ...previous,
        ...base,
        status: 'playing',
        positionMs: position >= duration ? 0 : position,
      };
    case 'seek':
      return {
        ...previous,
        ...base,
        status: previous.status === 'stopped' ? 'paused' : previous.status,
        positionMs: clamp(command.positionMs, 0, duration),
      };
    case 'track': {
      const track = findTrack(record, command.trackId);
      if (!track) {
        return previous;
      }
      return {
        ...base,
        side: track.side,
        trackId: track.id,
        status: previous.status === 'playing' ? 'playing' : 'paused',
        positionMs: 0,
      };
    }
    case 'side':
      return {
        ...base,
        side: command.side,
        trackId: firstTrackOn(record, command.side)?.id ?? null,
        status: 'stopped',
        positionMs: 0,
      };
    case 'stop':
      return { ...previous, ...base, status: 'stopped', positionMs: position };
  }
}

/** Server broadcasts can arrive out of order; only a higher revision replaces the state. */
export function isNewer(
  incoming: PlaybackState,
  current: PlaybackState | null,
): boolean {
  return !current || incoming.revision > current.revision;
}
