import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { fetchWatchParty } from '../api/watchPartyApi';
import { readWatchPartyView, type WatchPartyView } from '../model/watchParty';

export const WATCH_PARTY_UPDATE_EVENT = 'partner:watchparty:update';

export const watchPartyKeys = {
  view: ['couple', 'watchParty'] as const,
};

export function useWatchPartyView() {
  return useQuery({
    queryKey: watchPartyKeys.view,
    queryFn: fetchWatchParty,
    staleTime: 10_000,
    retry: false,
  });
}

/**
 * Keeps the shared session fresh from partner pushes while the screen is
 * open. Malformed payloads are dropped so the last good view stays on screen.
 */
export function useWatchPartySync(): void {
  const client = useQueryClient();
  useEffect(() => {
    const unsubscribe = realtimeClient.on(WATCH_PARTY_UPDATE_EVENT, payload => {
      try {
        client.setQueryData<WatchPartyView>(
          watchPartyKeys.view,
          readWatchPartyView(payload),
        );
      } catch {
        // Keep the last good view until the next push or fetch.
      }
    });
    return unsubscribe;
  }, [client]);
}
