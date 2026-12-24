import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { fetchCoDraw } from '../api/codrawApi';
import {
  readCoDrawLive,
  readCoDrawView,
  type CoDrawLiveStroke,
  type CoDrawView,
} from '../model/codraw';

export const CODRAW_UPDATE_EVENT = 'partner:codraw:update';
export const CODRAW_PRESENCE_EVENT = 'codraw:presence';
export const CODRAW_LIVE_EVENT = 'codraw:live';
export const CODRAW_LIVE_END_EVENT = 'codraw:live-end';

export const coDrawKeys = {
  view: ['couple', 'codraw'] as const,
};

export function useCoDrawView() {
  return useQuery({
    queryKey: coDrawKeys.view,
    queryFn: fetchCoDraw,
    staleTime: 5_000,
    retry: false,
  });
}

/**
 * Joins the shared board while the screen is open, applies canvas pushes,
 * and tracks the partner's in-progress stroke.
 */
export function useCoDrawSync(): {
  live: CoDrawLiveStroke | null;
} {
  const client = useQueryClient();
  const [live, setLive] = useState<CoDrawLiveStroke | null>(null);

  useEffect(() => {
    const join = () => {
      void realtimeClient.request('codraw:join').catch(() => undefined);
    };
    join();
    const stopConnect = realtimeClient.onConnect(join);

    const stopUpdate = realtimeClient.on(CODRAW_UPDATE_EVENT, payload => {
      try {
        client.setQueryData<CoDrawView>(
          coDrawKeys.view,
          readCoDrawView(payload),
        );
      } catch {
        // Keep the last good canvas until the next push or fetch.
      }
    });
    const stopPresence = realtimeClient.on(CODRAW_PRESENCE_EVENT, () => {
      void client.invalidateQueries({ queryKey: coDrawKeys.view });
    });
    const stopLive = realtimeClient.on(CODRAW_LIVE_EVENT, payload => {
      const next = readCoDrawLive(payload);
      if (next) {
        setLive(next);
      }
    });
    const stopLiveEnd = realtimeClient.on(CODRAW_LIVE_END_EVENT, () => {
      setLive(null);
    });

    return () => {
      stopConnect();
      stopUpdate();
      stopPresence();
      stopLive();
      stopLiveEnd();
      void realtimeClient.request('codraw:leave').catch(() => undefined);
      setLive(null);
    };
  }, [client]);

  return { live };
}
