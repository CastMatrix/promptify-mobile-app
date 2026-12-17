import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { fetchTrivia } from '../api/triviaApi';
import { readTriviaView, type TriviaView } from '../model/trivia';

export const TRIVIA_UPDATE_EVENT = 'partner:trivia:update';

export const triviaKeys = {
  view: ['couple', 'trivia'] as const,
};

export function useTriviaView() {
  return useQuery({
    queryKey: triviaKeys.view,
    queryFn: fetchTrivia,
    staleTime: 10_000,
    retry: false,
  });
}

/**
 * Keeps the shared session fresh from partner pushes while the screen is
 * open. Malformed payloads are dropped so the last good view stays on screen.
 */
export function useTriviaSync(): void {
  const client = useQueryClient();
  useEffect(() => {
    const unsubscribe = realtimeClient.on(TRIVIA_UPDATE_EVENT, payload => {
      try {
        client.setQueryData<TriviaView>(
          triviaKeys.view,
          readTriviaView(payload),
        );
      } catch {
        // Keep the last good view until the next push or fetch.
      }
    });
    return unsubscribe;
  }, [client]);
}
