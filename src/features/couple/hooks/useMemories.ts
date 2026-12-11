import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createDoodleMemory,
  createSnapMemory,
  fetchMemories,
  reactToMemory,
} from '../api/coupleApi';
import type { ApiMemory } from '../model/memoryParse';
import type { Stroke } from '../model/types';

export const coupleKeys = {
  memories: (kind?: ApiMemory['kind']) =>
    ['couple', 'memories', kind ?? 'all'] as const,
};

export function useMemories(kind?: ApiMemory['kind']) {
  return useQuery({
    queryKey: coupleKeys.memories(kind),
    queryFn: () => fetchMemories(kind),
    staleTime: 30_000,
  });
}

/** The partner's newest memory of a kind, for the home widget preview. */
export function useLatestReceivedMemory(
  kind: ApiMemory['kind'],
  youId: string | null | undefined,
): ApiMemory | null {
  const { data } = useMemories(kind);
  if (!youId) {
    return null;
  }
  return data?.find(memory => memory.authorId !== youId) ?? null;
}

export function useCreateDoodle() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { strokes: Stroke[]; note?: string }) =>
      createDoodleMemory(input),
    onSuccess: () => {
      client
        .invalidateQueries({ queryKey: coupleKeys.memories('doodle') })
        .catch(() => undefined);
    },
  });
}

export function useCreateSnap() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      mediaKey: string;
      note?: string;
      voiceMediaKey?: string;
      voiceDurationMs?: number;
      voiceWaveform?: number[];
    }) => createSnapMemory(input),
    onSuccess: () => {
      client
        .invalidateQueries({ queryKey: coupleKeys.memories('snap') })
        .catch(() => undefined);
    },
  });
}

export function useReactToMemory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { memoryId: string; emoji: string }) =>
      reactToMemory(input),
    onSuccess: () => {
      client
        .invalidateQueries({ queryKey: ['couple', 'memories'] })
        .catch(() => undefined);
    },
  });
}
