import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';
import type {
  MoodState,
  PartnerHome,
  PlaybackState,
  RecordReveal,
  RecordSummary,
  UploadTicket,
  VinylRecord,
  VinylSide,
  VinylTrack,
} from './types';

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function text(value: unknown, what: string): string {
  return typeof value === 'string' ? value : fail(what);
}

function optionalText(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function count(value: unknown, what: string): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : fail(what);
}

function side(value: unknown): VinylSide {
  return value === 'A' || value === 'B' ? value : fail('record side');
}

export function readTrack(value: unknown): VinylTrack {
  if (!isRecord(value)) {
    fail('track');
  }
  return {
    id: text(value.id, 'track'),
    side: side(value.side),
    position: count(value.position, 'track'),
    title: text(value.title, 'track'),
    durationMs: count(value.durationMs, 'track'),
    contentType: text(value.contentType, 'track'),
    audioUrl: text(value.audioUrl, 'track'),
  };
}

function readReveal(value: unknown): RecordReveal | null {
  if (!isRecord(value)) {
    return null;
  }
  return {
    locked: value.locked === true,
    message: optionalText(value.message),
    photoUrl: optionalText(value.photoUrl),
  };
}

export function readRecordSummary(value: unknown): RecordSummary {
  if (!isRecord(value) || !isRecord(value.from)) {
    fail('record');
  }
  const status = value.status === 'sent' ? 'sent' : 'draft';
  return {
    id: text(value.id, 'record'),
    title: text(value.title, 'record'),
    labelText: optionalText(value.labelText),
    labelColor: text(value.labelColor, 'record'),
    coverPhotoUrl: optionalText(value.coverPhotoUrl),
    status,
    direction: value.direction === 'received' ? 'received' : 'sent',
    from: {
      id: text(value.from.id, 'record'),
      name: text(value.from.name, 'record'),
    },
    trackCount: count(value.trackCount, 'record'),
    totalDurationMs: count(value.totalDurationMs, 'record'),
    hasReveal: value.hasReveal === true,
    sentAt: optionalText(value.sentAt),
    firstPlayedAt: optionalText(value.firstPlayedAt),
    completedAt: optionalText(value.completedAt),
  };
}

export function readRecord(value: unknown): VinylRecord {
  const summary = readRecordSummary(value);
  const sides = isRecord(value) && isRecord(value.sides) ? value.sides : {};
  const list = (raw: unknown) =>
    (Array.isArray(raw) ? raw.map(readTrack) : []).sort(
      (left, right) => left.position - right.position,
    );
  return {
    ...summary,
    sides: { A: list(sides.A), B: list(sides.B) },
    reveal: isRecord(value) ? readReveal(value.reveal) : null,
  };
}

export function readRecordList(value: unknown): RecordSummary[] {
  return Array.isArray(value)
    ? value.map(readRecordSummary)
    : fail('record list');
}

export function readPlayback(value: unknown): PlaybackState | null {
  if (!isRecord(value)) {
    return null;
  }
  const status = value.status;
  if (status !== 'playing' && status !== 'paused' && status !== 'stopped') {
    return null;
  }
  return {
    recordId: text(value.recordId, 'playback state'),
    side: side(value.side),
    trackId: optionalText(value.trackId),
    status,
    positionMs: count(value.positionMs, 'playback state'),
    startedAt: count(value.startedAt, 'playback state'),
    revision: count(value.revision, 'playback state'),
    updatedBy: optionalText(value.updatedBy),
  };
}

export interface SyncSnapshot {
  session: PlaybackState | null;
  partnerListening: boolean;
  partnerRecordId: string | null;
}

export function readSyncSnapshot(value: unknown): SyncSnapshot {
  if (!isRecord(value)) {
    return { session: null, partnerListening: false, partnerRecordId: null };
  }
  return {
    session: readPlayback(value.session),
    partnerListening: value.partnerListening === true,
    partnerRecordId: optionalText(value.partnerRecordId),
  };
}

export function readUploadTicket(value: unknown): UploadTicket {
  if (!isRecord(value) || !isRecord(value.headers)) {
    fail('upload link');
  }
  const headers: Record<string, string> = {};
  for (const [name, header] of Object.entries(value.headers)) {
    if (typeof header === 'string') {
      headers[name] = header;
    }
  }
  return {
    key: text(value.key, 'upload link'),
    uploadUrl: text(value.uploadUrl, 'upload link'),
    method: 'PUT',
    headers,
  };
}

function moodState(value: unknown): MoodState | null {
  if (!isRecord(value)) {
    return null;
  }
  const emoji = optionalText(value.emoji);
  const label = optionalText(value.label);
  if (!emoji || !label) {
    return null;
  }
  return { emoji, label, note: optionalText(value.note) };
}

export function readPartnerHome(value: unknown): PartnerHome {
  if (!isRecord(value)) {
    fail('home');
  }
  const partner = isRecord(value.partner) ? value.partner : null;
  const you = isRecord(value.you) ? value.you : null;
  const moods = isRecord(value.moods) ? value.moods : null;
  return {
    status:
      value.status === 'linked'
        ? 'linked'
        : value.status === 'unlinked'
        ? 'unlinked'
        : 'pending',
    inviteCode: optionalText(value.inviteCode),
    youId: you ? optionalText(you.id) : null,
    youName: you ? optionalText(you.name) : null,
    youAvatarUrl: you ? optionalText(you.avatarUrl) : null,
    partnerName: partner ? optionalText(partner.name) : null,
    partnerAvatarUrl: partner ? optionalText(partner.avatarUrl) : null,
    moods: {
      yours: moods ? moodState(moods.yours) : null,
      partner: moods ? moodState(moods.partner) : null,
    },
  };
}
