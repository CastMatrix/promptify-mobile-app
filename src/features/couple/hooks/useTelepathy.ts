import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { fetchTelepathy } from '../api/telepathyApi';
import { readTelepathyView, type TelepathyView } from '../model/telepathy';

export const TELEPATHY_UPDATE_EVENT = 'partner:telepathy:update';

export const telepathyKeys = {
  view: ['couple', 'telepathy'] as const,
};

export function useTelepathyView() {
  return useQuery({
    queryKey: telepathyKeys.view,
    queryFn: fetchTelepathy,
    staleTime: 10_000,
    retry: false,
  });
}

/**
 * Keeps the shared session fresh from partner pushes while the screen is
 * open. Malformed payloads are dropped so the last good view stays on screen.
 */
export function useTelepathySync(): void {
  const client = useQueryClient();
  useEffect(() => {
    const unsubscribe = realtimeClient.on(TELEPATHY_UPDATE_EVENT, payload => {
      try {
        client.setQueryData<TelepathyView>(
          telepathyKeys.view,
          readTelepathyView(payload),
        );
      } catch {
        // Keep the last good view until the next push or fetch.
      }
    });
    return unsubscribe;
  }, [client]);
}
