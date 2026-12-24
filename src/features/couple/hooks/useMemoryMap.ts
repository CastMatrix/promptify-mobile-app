import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import {
  fetchMapMemory,
  fetchMemoryMap,
  fetchReliveDay,
} from '../api/memoryMapApi';
import {
  readMemoryMapBoard,
  type MapFilter,
  type MemoryMapBoardView,
} from '../model/memoryMap';

export const MEMORY_MAP_UPDATE_EVENT = 'partner:memory-map:update';

export interface MapViewport {
  north: number;
  south: number;
  east: number;
  west: number;
}

export const memoryMapKeys = {
  board: (filter: MapFilter) => ['couple', 'memory-map', filter] as const,
  viewport: (filter: MapFilter, bounds: MapViewport) =>
    ['couple', 'memory-map', 'viewport', filter, bounds] as const,
  memory: (memoryId: string) =>
    ['couple', 'memory-map', 'detail', memoryId] as const,
  relive: (date: string) => ['couple', 'memory-map', 'relive', date] as const,
};

export function useMemoryMapBoard(filter: MapFilter) {
  return useQuery({
    queryKey: memoryMapKeys.board(filter),
    queryFn: () => fetchMemoryMap({ filter }),
    staleTime: 10_000,
    retry: false,
  });
}

export function useMemoryMapViewport(
  filter: MapFilter,
  bounds: MapViewport | null,
) {
  return useQuery({
    queryKey: memoryMapKeys.viewport(
      filter,
      bounds ?? { north: 0, south: 0, east: 0, west: 0 },
    ),
    queryFn: () => fetchMemoryMap({ filter, ...bounds! }),
    enabled: bounds !== null,
    staleTime: 8_000,
    retry: false,
    placeholderData: previous => previous,
  });
}

export function useMapMemory(memoryId: string) {
  return useQuery({
    queryKey: memoryMapKeys.memory(memoryId),
    queryFn: () => fetchMapMemory(memoryId),
    staleTime: 5_000,
    retry: false,
  });
}

export function useReliveDay(date: string) {
  return useQuery({
    queryKey: memoryMapKeys.relive(date),
    queryFn: () => fetchReliveDay(date),
    staleTime: 30_000,
    retry: false,
  });
}

export function useMemoryMapSync(): void {
  const client = useQueryClient();
  useEffect(() => {
    const unsubscribe = realtimeClient.on(MEMORY_MAP_UPDATE_EVENT, payload => {
      try {
        const board = readMemoryMapBoard(payload);
        client.setQueryData<MemoryMapBoardView>(
          memoryMapKeys.board('all'),
          board,
        );
        void client.invalidateQueries({ queryKey: ['couple', 'memory-map'] });
      } catch {
        // Keep the last good board until the next fetch.
      }
    });
    return unsubscribe;
  }, [client]);
}
