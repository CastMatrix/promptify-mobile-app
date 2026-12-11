import { apiClient } from '../../../core/api/apiClient';
import { ApiError } from '../../../core/api/apiError';
import { apiContract, fillPath } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import { getEnv } from '../../../core/config/appConfig';
import { AppError } from '../../../core/errors/AppError';
import {
  readPartnerHome,
  readPlayback,
  readRecord,
  readRecordList,
  readUploadTicket,
} from '../model/vinylParse';
import type {
  MediaPurpose,
  PartnerHome,
  PlaybackState,
  RecordBox,
  RecordSummary,
  VinylRecord,
  VinylSide,
} from '../model/types';

/** Local-storage URLs are relative to the API; S3 URLs are already absolute. */
export function absoluteUrl(url: string): string {
  return url.startsWith('/') ? `${getEnv().API_BASE_URL}${url}` : url;
}

function absoluteRecord(record: VinylRecord): VinylRecord {
  const media = (url: string | null) => (url ? absoluteUrl(url) : null);
  return {
    ...record,
    coverPhotoUrl: media(record.coverPhotoUrl),
    sides: {
      A: record.sides.A.map(track => ({
        ...track,
        audioUrl: absoluteUrl(track.audioUrl),
      })),
      B: record.sides.B.map(track => ({
        ...track,
        audioUrl: absoluteUrl(track.audioUrl),
      })),
    },
    reveal: record.reveal
      ? { ...record.reveal, photoUrl: media(record.reveal.photoUrl) }
      : null,
  };
}

function withAbsoluteHome(home: PartnerHome): PartnerHome {
  const media = (url: string | null) => (url ? absoluteUrl(url) : null);
  return {
    ...home,
    youAvatarUrl: media(home.youAvatarUrl),
    partnerAvatarUrl: media(home.partnerAvatarUrl),
  };
}

function recordPath(path: string, recordId: string): string {
  return fillPath(path, { recordId });
}

export interface RecordDraft {
  title: string;
  labelColor: string;
  labelText?: string | null;
  coverPhotoKey?: string | null;
  revealMessage?: string | null;
  revealPhotoKey?: string | null;
}

export async function listRecords(box: RecordBox): Promise<RecordSummary[]> {
  const response = await apiClient.get(apiContract.vinyl.records.path, {
    params: { box, limit: 50 },
  });
  return readRecordList(readSuccessData(response.data)).map(item => ({
    ...item,
    coverPhotoUrl: item.coverPhotoUrl ? absoluteUrl(item.coverPhotoUrl) : null,
  }));
}

export async function getRecord(recordId: string): Promise<VinylRecord> {
  const response = await apiClient.get(
    recordPath(apiContract.vinyl.record.path, recordId),
  );
  return absoluteRecord(readRecord(readSuccessData(response.data)));
}

export async function createRecord(draft: RecordDraft): Promise<VinylRecord> {
  const response = await apiClient.post(
    apiContract.vinyl.createRecord.path,
    draft,
  );
  return absoluteRecord(readRecord(readSuccessData(response.data)));
}

export async function updateRecord(
  recordId: string,
  patch: Partial<RecordDraft>,
): Promise<VinylRecord> {
  const response = await apiClient.patch(
    recordPath(apiContract.vinyl.updateRecord.path, recordId),
    patch,
  );
  return absoluteRecord(readRecord(readSuccessData(response.data)));
}

export async function deleteRecord(recordId: string): Promise<void> {
  await apiClient.delete(
    recordPath(apiContract.vinyl.deleteRecord.path, recordId),
  );
}

export async function addTrack(
  recordId: string,
  track: {
    side: VinylSide;
    title: string;
    audioKey: string;
    durationMs: number;
  },
): Promise<VinylRecord> {
  const response = await apiClient.post(
    recordPath(apiContract.vinyl.addTrack.path, recordId),
    track,
  );
  return absoluteRecord(readRecord(readSuccessData(response.data)));
}

export async function removeTrack(
  recordId: string,
  trackId: string,
): Promise<VinylRecord> {
  const response = await apiClient.delete(
    fillPath(apiContract.vinyl.removeTrack.path, { recordId, trackId }),
  );
  return absoluteRecord(readRecord(readSuccessData(response.data)));
}

export async function sendRecord(recordId: string): Promise<VinylRecord> {
  const response = await apiClient.post(
    recordPath(apiContract.vinyl.send.path, recordId),
  );
  return absoluteRecord(readRecord(readSuccessData(response.data)));
}

export async function completeRecord(recordId: string): Promise<VinylRecord> {
  const response = await apiClient.post(
    recordPath(apiContract.vinyl.complete.path, recordId),
  );
  return absoluteRecord(readRecord(readSuccessData(response.data)));
}

export async function fetchPlaybackSession(): Promise<PlaybackState | null> {
  const response = await apiClient.get(apiContract.vinyl.session.path);
  const data = readSuccessData(response.data) as { session?: unknown } | null;
  return readPlayback(data?.session);
}

/**
 * Uploads a local file straight to storage through a signed URL and returns its key.
 * The API only ever sees the key.
 */
export async function uploadMedia(input: {
  purpose: MediaPurpose;
  fileUri: string;
  contentType: string;
}): Promise<string> {
  const file = await fetch(input.fileUri);
  const blob = await file.blob();
  if (blob.size <= 0) {
    throw new AppError(
      'upload_empty',
      'That file is empty. Try recording again.',
    );
  }
  const ticketResponse = await apiClient.post(apiContract.vinyl.uploads.path, {
    purpose: input.purpose,
    contentType: input.contentType,
    sizeBytes: blob.size,
  });
  const ticket = readUploadTicket(readSuccessData(ticketResponse.data));
  const uploaded = await fetch(absoluteUrl(ticket.uploadUrl), {
    method: ticket.method,
    headers: ticket.headers,
    body: blob,
  });
  if (!uploaded.ok) {
    throw new AppError(
      'upload_failed',
      'The upload did not finish. Try again.',
    );
  }
  return ticket.key;
}

/** The caller's backend home, or null when they have not created or joined one yet. */
export async function fetchPartnerHome(): Promise<PartnerHome | null> {
  try {
    const response = await apiClient.get(apiContract.couples.current.path);
    return withAbsoluteHome(readPartnerHome(readSuccessData(response.data)));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function createPartnerHome(): Promise<PartnerHome> {
  const response = await apiClient.post(apiContract.couples.create.path);
  return withAbsoluteHome(readPartnerHome(readSuccessData(response.data)));
}

export async function joinPartnerHome(code: string): Promise<PartnerHome> {
  const response = await apiClient.post(apiContract.couples.join.path, {
    code,
  });
  return withAbsoluteHome(readPartnerHome(readSuccessData(response.data)));
}

/** Dissolves the caller's home on the server; the partner is told live. */
export async function unlinkPartnerHome(): Promise<void> {
  await apiClient.delete(apiContract.couples.unlink.path);
}

/** Saves the caller's current mood on the home; the partner is told live. */
export async function updateMood(input: {
  emoji: string;
  label: string;
  note?: string;
}): Promise<PartnerHome> {
  const response = await apiClient.put(apiContract.couples.mood.path, input);
  return withAbsoluteHome(readPartnerHome(readSuccessData(response.data)));
}
