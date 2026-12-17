import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { fetchMoments } from '../api/momentApi';
import { readMomentsView, type MomentsView } from '../model/moment';

export const MOMENT_UPDATE_EVENT = 'partner:moment:update';

export const momentsKeys = {
  view: ['couple', 'moments'] as const,
};

export function useMomentsView() {
  return useQuery({
    queryKey: momentsKeys.view,
    queryFn: fetchMoments,
    staleTime: 10_000,
    retry: false,
  });
}

/**
 * Keeps the shared vault fresh from partner pushes while the screen is open.
 * Malformed payloads are dropped so the last good view stays on screen.
 */
export function useMomentSync(): void {
  const client = useQueryClient();
  useEffect(() => {
    const unsubscribe = realtimeClient.on(MOMENT_UPDATE_EVENT, payload => {
      try {
        client.setQueryData<MomentsView>(
          momentsKeys.view,
          readMomentsView(payload),
        );
      } catch {
        // Keep the last good view until the next push or fetch.
      }
    });
    return unsubscribe;
  }, [client]);
}
