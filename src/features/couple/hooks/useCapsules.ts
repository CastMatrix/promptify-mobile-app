import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { fetchCapsules } from '../api/capsuleApi';
import { readCapsulesView, type CapsulesView } from '../model/capsule';

export const CAPSULE_UPDATE_EVENT = 'partner:capsule:update';

export const capsuleKeys = {
  view: ['couple', 'capsules'] as const,
};

export function useCapsulesView() {
  return useQuery({
    queryKey: capsuleKeys.view,
    queryFn: fetchCapsules,
    staleTime: 10_000,
    retry: false,
  });
}

/**
 * Keeps the capsule list fresh from partner pushes while the screen is open.
 * Malformed payloads are dropped so the last good view stays on screen.
 */
export function useCapsuleSync(): void {
  const client = useQueryClient();
  useEffect(() => {
    const unsubscribe = realtimeClient.on(CAPSULE_UPDATE_EVENT, payload => {
      try {
        client.setQueryData<CapsulesView>(
          capsuleKeys.view,
          readCapsulesView(payload),
        );
      } catch {
        // Keep the last good view until the next push or fetch.
      }
    });
    return unsubscribe;
  }, [client]);
}
