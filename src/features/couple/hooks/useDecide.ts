import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { fetchDecisionView } from '../api/decisionApi';
import { readDecideView, type DecideView } from '../model/decision';

export const DECIDE_UPDATE_EVENT = 'partner:decide:update';

export const decisionKeys = {
  view: ['couple', 'decide'] as const,
};

export function useDecisionView() {
  return useQuery({
    queryKey: decisionKeys.view,
    queryFn: fetchDecisionView,
    staleTime: 10_000,
    retry: false,
  });
}

/**
 * Keeps the decide view fresh from partner pushes while the screen is open.
 * Malformed payloads are dropped so the last good view stays on screen.
 */
export function useDecisionSync(): void {
  const client = useQueryClient();
  useEffect(() => {
    const unsubscribe = realtimeClient.on(DECIDE_UPDATE_EVENT, payload => {
      try {
        client.setQueryData<DecideView>(
          decisionKeys.view,
          readDecideView(payload),
        );
      } catch {
        // Keep the last good view until the next push or fetch.
      }
    });
    return unsubscribe;
  }, [client]);
}
