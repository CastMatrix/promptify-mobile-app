import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { isRecord } from '../../../core/api/envelope';
import { vinylKeys } from '../../vinyl/hooks/useVinylRecords';
import { questionKeys } from './useDailyQuestion';

/** New partner memories refresh the memory lists without a manual pull. */
export function useMemoryUpdates(): void {
  const client = useQueryClient();
  useEffect(() => {
    const refresh = (payload?: unknown) => {
      client
        .invalidateQueries({ queryKey: ['couple', 'memories'] })
        .catch(() => undefined);
      if (isRecord(payload) && payload.kind === 'qa') {
        client
          .invalidateQueries({ queryKey: questionKeys.daily })
          .catch(() => undefined);
      }
    };
    const offCreated = realtimeClient.on('memory:created', refresh);
    const offConnect = realtimeClient.onConnect(refresh);
    return () => {
      offCreated();
      offConnect();
    };
  }, [client]);
}

/** Partner mood changes refresh the home (and its moods) without a manual pull. */
export function useMoodUpdates(): void {
  const client = useQueryClient();
  useEffect(() => {
    const refresh = () => {
      client
        .invalidateQueries({ queryKey: vinylKeys.home })
        .catch(() => undefined);
    };
    const offUpdated = realtimeClient.on('mood:updated', refresh);
    const offConnect = realtimeClient.onConnect(refresh);
    return () => {
      offUpdated();
      offConnect();
    };
  }, [client]);
}
