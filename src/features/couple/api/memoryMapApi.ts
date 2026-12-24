import { apiClient } from '../../../core/api/apiClient';
import { apiContract, fillPath } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import { absoluteUrl } from '../../vinyl/api/vinylApi';
import {
  readMapMemoryDetail,
  readMemoryMapBoard,
  readPlaceHit,
  readPlaceHits,
  readReliveDay,
  type MapFilter,
  type MapMemoryDetailView,
  type MapMemoryView,
  type MapMemoryWrite,
  type MemoryMapBoardView,
  type PlaceHit,
  type ReliveDayView,
} from '../model/memoryMap';

function withAbsoluteMemory(memory: MapMemoryView): MapMemoryView {
  return {
    ...memory,
    coverUrl: memory.coverUrl ? absoluteUrl(memory.coverUrl) : null,
    voiceUrl: memory.voiceUrl ? absoluteUrl(memory.voiceUrl) : null,
    voiceDurationMs: memory.voiceDurationMs,
    media: memory.media.map(item => ({
      ...item,
      url: item.url ? absoluteUrl(item.url) : null,
    })),
  };
}

function withAbsoluteBoard(view: MemoryMapBoardView): MemoryMapBoardView {
  return {
    ...view,
    memories: view.memories.map(withAbsoluteMemory),
    journeys: view.journeys.map(journey => ({
      ...journey,
      stops: journey.stops.map(withAbsoluteMemory),
    })),
  };
}

export async function fetchMemoryMap(input?: {
  filter?: MapFilter;
  north?: number;
  south?: number;
  east?: number;
  west?: number;
}): Promise<MemoryMapBoardView> {
  const response = await apiClient.get(apiContract.couples.memoryMapView.path, {
    params: input,
  });
  return withAbsoluteBoard(readMemoryMapBoard(readSuccessData(response.data)));
}

export async function fetchMapMemory(
  memoryId: string,
): Promise<MapMemoryDetailView> {
  const response = await apiClient.get(
    fillPath(apiContract.couples.memoryMapDetail.path, { memoryId }),
  );
  const detail = readMapMemoryDetail(readSuccessData(response.data));
  return {
    ...withAbsoluteMemory(detail),
    related: detail.related.map(withAbsoluteMemory),
  };
}

export async function createMapMemory(
  input: MapMemoryWrite,
): Promise<MemoryMapBoardView> {
  const response = await apiClient.post(
    apiContract.couples.memoryMapCreate.path,
    input,
  );
  return withAbsoluteBoard(readMemoryMapBoard(readSuccessData(response.data)));
}

export async function updateMapMemory(
  memoryId: string,
  input: Partial<MapMemoryWrite>,
): Promise<MemoryMapBoardView> {
  const response = await apiClient.patch(
    fillPath(apiContract.couples.memoryMapUpdate.path, { memoryId }),
    input,
  );
  return withAbsoluteBoard(readMemoryMapBoard(readSuccessData(response.data)));
}

export async function deleteMapMemory(
  memoryId: string,
): Promise<MemoryMapBoardView> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.memoryMapDelete.path, { memoryId }),
  );
  return withAbsoluteBoard(readMemoryMapBoard(readSuccessData(response.data)));
}

export async function addMapMemoryMedia(
  memoryId: string,
  media: NonNullable<MapMemoryWrite['media']>,
): Promise<MapMemoryDetailView> {
  const response = await apiClient.post(
    fillPath(apiContract.couples.memoryMapMedia.path, { memoryId }),
    { media },
  );
  const detail = readMapMemoryDetail(readSuccessData(response.data));
  return {
    ...withAbsoluteMemory(detail),
    related: detail.related.map(withAbsoluteMemory),
  };
}

export async function fetchReliveDay(date?: string): Promise<ReliveDayView> {
  const response = await apiClient.get(
    apiContract.couples.memoryMapRelive.path,
    {
      params: date ? { date } : undefined,
    },
  );
  const view = readReliveDay(readSuccessData(response.data));
  return { ...view, memories: view.memories.map(withAbsoluteMemory) };
}

export async function searchMapPlaces(query: string): Promise<PlaceHit[]> {
  const response = await apiClient.get(
    apiContract.couples.memoryMapSearch.path,
    {
      params: { q: query },
    },
  );
  return readPlaceHits(readSuccessData(response.data));
}

export async function reverseMapPlace(
  latitude: number,
  longitude: number,
): Promise<PlaceHit | null> {
  const response = await apiClient.get(
    apiContract.couples.memoryMapReverse.path,
    { params: { latitude, longitude } },
  );
  const data = readSuccessData(response.data);
  return data ? readPlaceHit(data) : null;
}

export async function saveMemoryMapPrefs(
  nearbyReminders: boolean,
): Promise<void> {
  await apiClient.patch(apiContract.couples.memoryMapPrefs.path, {
    nearbyReminders,
  });
}

export async function createMapJourney(input: {
  title: string;
  description?: string;
  memoryIds: string[];
}): Promise<MemoryMapBoardView> {
  const response = await apiClient.post(
    apiContract.couples.memoryMapJourneyCreate.path,
    input,
  );
  return withAbsoluteBoard(readMemoryMapBoard(readSuccessData(response.data)));
}

export async function updateMapJourney(
  journeyId: string,
  input: { title?: string; description?: string; memoryIds?: string[] },
): Promise<MemoryMapBoardView> {
  const response = await apiClient.patch(
    fillPath(apiContract.couples.memoryMapJourneyUpdate.path, { journeyId }),
    input,
  );
  return withAbsoluteBoard(readMemoryMapBoard(readSuccessData(response.data)));
}

export async function deleteMapJourney(
  journeyId: string,
): Promise<MemoryMapBoardView> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.memoryMapJourneyDelete.path, { journeyId }),
  );
  return withAbsoluteBoard(readMemoryMapBoard(readSuccessData(response.data)));
}
