import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import {
  fetchMoments,
  readMoments,
  respondToMoment,
  type MomentResponseInput,
} from '../api/momentApi';
import type { MomentsView } from '../model/moment';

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
          readMoments(payload),
        );
      } catch {
        // Keep the last good view until the next push or fetch.
      }
    });
    return unsubscribe;
  }, [client]);
}

/** Favourites and reactions show at once and settle with the server's answer. */
export function useRespondToMoment(onError: (error: unknown) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: respondToMoment,
    onMutate: async (input: MomentResponseInput) => {
      await client.cancelQueries({ queryKey: momentsKeys.view });
      client.setQueryData<MomentsView>(momentsKeys.view, view =>
        view
          ? {
              ...view,
              moments: view.moments.map(moment =>
                moment.id === input.momentId
                  ? {
                      ...moment,
                      favorite: input.favorite ?? moment.favorite,
                      myReaction:
                        input.reaction === undefined
                          ? moment.myReaction
                          : input.reaction,
                      myComment:
                        input.comment === undefined
                          ? moment.myComment
                          : input.comment,
                    }
                  : moment,
              ),
            }
          : view,
      );
    },
    onSuccess: view => client.setQueryData(momentsKeys.view, view),
    onError: error => {
      void client.invalidateQueries({ queryKey: momentsKeys.view });
      onError(error);
    },
  });
}
