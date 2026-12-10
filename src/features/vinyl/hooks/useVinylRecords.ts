import { useEffect } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';

import { useFeature } from '../../../core/features/featureFlags';
import { realtimeClient } from '../../../core/realtime/socketClient';
import {
  createPartnerHome,
  fetchPartnerHome,
  getRecord,
  joinPartnerHome,
  listRecords,
} from '../api/vinylApi';
import type { RecordBox, VinylRecord } from '../model/types';

export const vinylKeys = {
  all: ['vinyl'] as const,
  list: (box: RecordBox) => ['vinyl', 'records', box] as const,
  record: (recordId: string) => ['vinyl', 'record', recordId] as const,
  home: ['vinyl', 'home'] as const,
};

export function storeRecord(client: QueryClient, record: VinylRecord): void {
  client.setQueryData(vinylKeys.record(record.id), record);
  client
    .invalidateQueries({ queryKey: ['vinyl', 'records'] })
    .catch(() => undefined);
}

export function useRecordList(box: RecordBox, hasHome: boolean) {
  const enabled = useFeature('vinylRecords');
  return useQuery({
    queryKey: vinylKeys.list(box),
    queryFn: () => listRecords(box),
    enabled: enabled && hasHome,
    staleTime: 30_000,
  });
}

export function useRecord(recordId: string | undefined) {
  const enabled = useFeature('vinylRecords');
  return useQuery({
    queryKey: vinylKeys.record(recordId ?? 'none'),
    queryFn: () => getRecord(recordId as string),
    enabled: enabled && Boolean(recordId),
    // Media links are signed and expire, so a record is refetched when reopened.
    staleTime: 5 * 60_000,
  });
}

/**
 * The caller's backend couple home. The couples endpoints stay available whenever
 * vinyl records are switched off, and the invite screen is the entry gate into the
 * app, so this query is never tied to the vinyl flag. While the home is waiting for
 * the partner, it re-checks every few seconds so the creator moves into the app as
 * soon as the partner joins.
 */
export function usePartnerHome() {
  const client = useQueryClient();
  const home = useQuery({
    queryKey: vinylKeys.home,
    queryFn: fetchPartnerHome,
    staleTime: 10_000,
    refetchInterval: query =>
      query.state.data?.status === 'pending' ? 5000 : false,
  });
  const create = useMutation({
    mutationFn: createPartnerHome,
    onSuccess: value => client.setQueryData(vinylKeys.home, value),
  });
  const join = useMutation({
    mutationFn: joinPartnerHome,
    onSuccess: value => client.setQueryData(vinylKeys.home, value),
  });
  return { home, create, join };
}

/** New and finished records from the partner refresh the lists without a pull. */
export function useRecordInboxUpdates(): void {
  const client = useQueryClient();
  const enabled = useFeature('vinylRecords');
  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    const refresh = () => {
      client
        .invalidateQueries({ queryKey: vinylKeys.all })
        .catch(() => undefined);
    };
    const offReceived = realtimeClient.on('vinyl:record', refresh);
    const offCompleted = realtimeClient.on('vinyl:record-completed', refresh);
    const offConnect = realtimeClient.onConnect(refresh);
    return () => {
      offReceived();
      offCompleted();
      offConnect();
    };
  }, [client, enabled]);
}
