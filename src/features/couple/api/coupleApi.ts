import { apiClient } from '../../../core/api/apiClient';
import { apiContract, fillPath } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import { AppError } from '../../../core/errors/AppError';
import { absoluteUrl } from '../../vinyl/api/vinylApi';
import { readUploadTicket } from '../../vinyl/model/vinylParse';
import type { Stroke } from '../model/types';
import {
  downsampleStrokes,
  readDailyQuestion,
  readMemory,
  readMemoryList,
  type ApiMemory,
  type DailyQuestion,
} from '../model/memoryParse';

/** Sends a doodle to the shared home; the partner is told live. */
export async function createDoodleMemory(input: {
  strokes: Stroke[];
  note?: string;
}): Promise<ApiMemory> {
  const response = await apiClient.post(
    apiContract.couples.memoriesCreate.path,
    {
      kind: 'doodle',
      strokes: downsampleStrokes(input.strokes),
      note: input.note,
    },
  );
  return readMemory(readSuccessData(response.data));
}

/**
 * Uploads a snap photo straight to storage through a signed URL and returns its key.
 * The API only ever sees the key, same as vinyl media.
 */
export async function uploadSnapMedia(input: {
  fileUri: string;
  contentType: string;
  purpose: 'snap-photo' | 'chat-photo' | 'voice-note' | 'capsule-video';
}): Promise<string> {
  const file = await fetch(input.fileUri);
  const blob = await file.blob();
  if (blob.size <= 0) {
    throw new AppError('upload_empty', 'That file is empty. Try another one.');
  }
  const ticketResponse = await apiClient.post(
    apiContract.couples.snapUpload.path,
    {
      contentType: input.contentType,
      sizeBytes: blob.size,
      purpose: input.purpose,
    },
  );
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

export function uploadSnapPhoto(input: {
  fileUri: string;
  contentType: string;
}): Promise<string> {
  return uploadSnapMedia({ ...input, purpose: 'snap-photo' });
}

/** Local-storage URLs are relative to the API; make them absolute like vinyl media. */
function withAbsoluteSnap(memory: ApiMemory): ApiMemory {
  if (!memory.snap) {
    return memory;
  }
  const { snap } = memory;
  return {
    ...memory,
    snap: {
      ...snap,
      photoUrl: snap.photoUrl ? absoluteUrl(snap.photoUrl) : snap.photoUrl,
      voice: snap.voice
        ? {
            ...snap.voice,
            url: snap.voice.url ? absoluteUrl(snap.voice.url) : snap.voice.url,
          }
        : snap.voice,
    },
  };
}

/** Sends a real snap photo to the shared home; the partner is told live. */
export async function createSnapMemory(input: {
  mediaKey: string;
  note?: string;
  voiceMediaKey?: string;
  voiceDurationMs?: number;
  voiceWaveform?: number[];
}): Promise<ApiMemory> {
  const response = await apiClient.post(
    apiContract.couples.memoriesCreate.path,
    {
      kind: 'snap',
      mediaKey: input.mediaKey,
      note: input.note,
      voiceMediaKey: input.voiceMediaKey,
      voiceDurationMs: input.voiceDurationMs,
      voiceWaveform: input.voiceWaveform,
    },
  );
  return withAbsoluteSnap(readMemory(readSuccessData(response.data)));
}

/** Newest-first memories of one kind (or every kind) from the shared home. */
export async function fetchMemories(
  kind?: ApiMemory['kind'],
): Promise<ApiMemory[]> {
  const response = await apiClient.get(apiContract.couples.memoriesList.path, {
    params: { ...(kind ? { kind } : {}), page: 1, limit: 20 },
  });
  return readMemoryList(readSuccessData(response.data)).map(withAbsoluteSnap);
}

/** Today's shared question with both answers once unlocked. */
export async function fetchDailyQuestion(): Promise<DailyQuestion> {
  const response = await apiClient.get(apiContract.couples.question.path);
  return readDailyQuestion(readSuccessData(response.data));
}

/** Answers today's question; the reply comes back with the updated question view. */
export async function answerDailyQuestion(input: {
  answer: string;
}): Promise<DailyQuestion> {
  const response = await apiClient.post(
    apiContract.couples.questionAnswer.path,
    {
      answer: input.answer,
    },
  );
  return readDailyQuestion(readSuccessData(response.data));
}

/** Saves your reaction on a partner's memory; the server stores one emoji per memory. */
export async function reactToMemory(input: {
  memoryId: string;
  emoji: string;
}): Promise<ApiMemory> {
  const response = await apiClient.post(
    fillPath(apiContract.couples.memoryReaction.path, {
      memoryId: input.memoryId,
    }),
    { emoji: input.emoji },
  );
  return withAbsoluteSnap(readMemory(readSuccessData(response.data)));
}
