import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { fetchSplitSnap } from '../api/splitSnapApi';
import { readSplitSnapView, type SplitSnapView } from '../model/splitSnap';

export const SPLIT_SNAP_UPDATE_EVENT = 'partner:split-snap:update';

export const splitSnapKeys = {
  view: ['couple', 'split-snap'] as const,
};

export function useSplitSnapView() {
  return useQuery({
    queryKey: splitSnapKeys.view,
    queryFn: fetchSplitSnap,
    staleTime: 5_000,
    retry: false,
  });
}

/**
 * Keeps the shared window fresh from partner pushes while the screen is
 * open. Malformed payloads are dropped so the last good view stays on
 * screen.
 */
export function useSplitSnapSync(): void {
  const client = useQueryClient();
  useEffect(() => {
    const unsubscribe = realtimeClient.on(SPLIT_SNAP_UPDATE_EVENT, payload => {
      try {
        client.setQueryData<SplitSnapView>(
          splitSnapKeys.view,
          readSplitSnapView(payload),
        );
      } catch {
        // Keep the last good view until the next push or fetch.
      }
    });
    return unsubscribe;
  }, [client]);
}
