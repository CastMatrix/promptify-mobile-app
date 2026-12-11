import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';
import type { Stroke } from './types';

export interface ApiMemoryVoice {
  /** Signed URL of the attached voice note; null when storage did not sign one. */
  url: string | null;
  durationMs: number;
  waveform: number[];
}

export interface ApiMemorySnap {
  id: string;
  label: string;
  color: string;
  /** Signed URL of the real snap photo; null for legacy preset snaps. */
  photoUrl: string | null;
  /** Voice note attached to the snap, WhatsApp-style; null when none. */
  voice: ApiMemoryVoice | null;
}

/** A memory as served by the couples API (`GET /couples/current/memories`). */
export interface ApiMemory {
  id: string;
  kind: 'doodle' | 'snap' | 'qa' | 'mood';
  title: string;
  createdAt: string;
  authorId: string;
  note: string | null;
  strokes: Stroke[];
  reactionEmoji: string | null;
  snap: ApiMemorySnap | null;
}

/** Mirrors the server's per-stroke point cap; longer strokes are thinned before sending. */
export const DOODLE_MAX_POINTS = 500;

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function text(value: unknown, what: string): string {
  return typeof value === 'string' ? value : fail(what);
}

function optionalText(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function readStroke(value: unknown): Stroke {
  if (!isRecord(value)) {
    return fail('doodle stroke');
  }
  if (!Array.isArray(value.points)) {
    return fail('doodle stroke');
  }
  const points = value.points.map(point => {
    if (
      !isRecord(point) ||
      typeof point.x !== 'number' ||
      typeof point.y !== 'number'
    ) {
      return fail('doodle point');
    }
    return { x: point.x, y: point.y };
  });
  return {
    id: text(value.id, 'doodle stroke'),
    color: text(value.color, 'doodle stroke'),
    width:
      typeof value.width === 'number' ? value.width : fail('doodle stroke'),
    points,
  };
}

function readVoice(value: unknown): ApiMemoryVoice | null {
  if (!isRecord(value)) {
    return null;
  }
  return {
    url: optionalText(value.url),
    durationMs: typeof value.durationMs === 'number' ? value.durationMs : 0,
    waveform: Array.isArray(value.waveform)
      ? value.waveform.filter(
          (bar): bar is number =>
            typeof bar === 'number' && Number.isFinite(bar),
        )
      : [],
  };
}

export function readMemory(value: unknown): ApiMemory {
  if (!isRecord(value)) {
    return fail('memory');
  }
  const kind = value.kind;
  if (
    kind !== 'doodle' &&
    kind !== 'snap' &&
    kind !== 'qa' &&
    kind !== 'mood'
  ) {
    return fail('memory kind');
  }
  const reaction = isRecord(value.reaction) ? value.reaction : null;
  const snap = isRecord(value.snap) ? value.snap : null;
  return {
    id: text(value.id, 'memory'),
    kind,
    title: text(value.title, 'memory'),
    createdAt: text(value.createdAt, 'memory'),
    authorId: text(value.authorId, 'memory'),
    note: optionalText(value.note),
    strokes: Array.isArray(value.strokes) ? value.strokes.map(readStroke) : [],
    reactionEmoji: reaction ? optionalText(reaction.emoji) : null,
    snap: snap
      ? {
          id: text(snap.id, 'snap'),
          label: text(snap.label, 'snap'),
          color: text(snap.color, 'snap'),
          photoUrl: optionalText(snap.photoUrl),
          voice: readVoice(snap.voice),
        }
      : null,
  };
}

/** The daily question as served by `GET /couples/current/question`. */
export interface DailyQuestion {
  number: number;
  prompt: string;
  streak: number;
  yourAnswer: string | null;
  partnerAnswer: string | null;
  partnerHasAnswered: boolean;
  locked: boolean;
}

export function readDailyQuestion(value: unknown): DailyQuestion {
  if (!isRecord(value)) {
    return fail('daily question');
  }
  return {
    number:
      typeof value.number === 'number'
        ? value.number
        : fail('daily question number'),
    prompt: text(value.prompt, 'daily question prompt'),
    streak:
      typeof value.streak === 'number'
        ? value.streak
        : fail('daily question streak'),
    yourAnswer: optionalText(value.yourAnswer),
    partnerAnswer: optionalText(value.partnerAnswer),
    partnerHasAnswered: value.partnerHasAnswered === true,
    locked: value.locked === true,
  };
}

export function readMemoryList(value: unknown): ApiMemory[] {
  // The list endpoint sends `data: page.items` (a bare array) with pagination
  // as a sibling envelope field; tolerate a wrapped `{items}` shape too.
  const items = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value.items)
    ? value.items
    : null;
  if (!items) {
    return fail('memory list');
  }
  return items.map(readMemory);
}

/** Thin long strokes (stride sampling, endpoints kept) so sends stay under the server cap. */
export function downsampleStrokes(
  strokes: Stroke[],
  maxPoints: number = DOODLE_MAX_POINTS,
): Stroke[] {
  return strokes.map(stroke => {
    if (stroke.points.length <= maxPoints) {
      return stroke;
    }
    const stride = Math.ceil(stroke.points.length / maxPoints);
    const sampled = stroke.points.filter((_, index) => index % stride === 0);
    const last = stroke.points[stroke.points.length - 1];
    if (last && sampled[sampled.length - 1] !== last) {
      if (sampled.length >= maxPoints) {
        sampled[sampled.length - 1] = last;
      } else {
        sampled.push(last);
      }
    }
    return { ...stroke, points: sampled };
  });
}
