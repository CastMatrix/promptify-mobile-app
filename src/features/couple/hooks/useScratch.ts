import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { fetchScratch } from '../api/scratchApi';
import { readScratchView, type ScratchView } from '../model/scratch';

export const SCRATCH_UPDATE_EVENT = 'partner:scratch:update';

export const scratchKeys = {
  view: ['couple', 'scratch'] as const,
};

export function useScratchView() {
  return useQuery({
    queryKey: scratchKeys.view,
    queryFn: fetchScratch,
    staleTime: 10_000,
    retry: false,
  });
}

/**
 * Keeps the shared card fresh from partner pushes while the screen is
 * open. Malformed payloads are dropped so the last good view stays on
 * screen.
 */
export function useScratchSync(): void {
  const client = useQueryClient();
  useEffect(() => {
    const unsubscribe = realtimeClient.on(SCRATCH_UPDATE_EVENT, payload => {
      try {
        client.setQueryData<ScratchView>(
          scratchKeys.view,
          readScratchView(payload),
        );
      } catch {
        // Keep the last good view until the next push or fetch.
      }
    });
    return unsubscribe;
  }, [client]);
}
