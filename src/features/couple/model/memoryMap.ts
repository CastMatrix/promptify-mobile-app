import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';

export const MAP_VISIBILITIES = ['private', 'partner', 'shared'] as const;
export const MAP_FILTERS = ['all', 'mine', 'partner', 'ours'] as const;
export const MAP_LOCATION_SOURCES = [
  'photo_exif',
  'manual_selection',
  'current_location',
  'imported',
] as const;

export type MapVisibility = (typeof MAP_VISIBILITIES)[number];
export type MapFilter = (typeof MAP_FILTERS)[number];
export type MapOwnership = 'mine' | 'partner' | 'ours';
export type MapLocationSource = (typeof MAP_LOCATION_SOURCES)[number];

export interface MapMediaView {
  id: string;
  url: string | null;
  mediaType: 'photo' | 'video';
  capturedAt: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface MapMemoryView {
  id: string;
  title: string;
  description: string | null;
  visibility: MapVisibility;
  ownership: MapOwnership;
  mine: boolean;
  canEdit: boolean;
  memoryDate: string;
  capturedAt: string | null;
  latitude: number | null;
  longitude: number | null;
  altitude: number | null;
  placeName: string | null;
  formattedAddress: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  locationSource: MapLocationSource | null;
  collection: string | null;
  coverUrl: string | null;
  media: MapMediaView[];
  voiceUrl: string | null;
  voiceDurationMs: number | null;
  source?: 'map' | 'moment';
  momentId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MapMemoryDetailView extends MapMemoryView {
  related: MapMemoryView[];
}

export interface MapJourneyView {
  id: string;
  title: string;
  description: string | null;
  mine: boolean;
  stops: MapMemoryView[];
  createdAt: string;
}

export interface MemoryMapBoardView {
  memories: MapMemoryView[];
  journeys: MapJourneyView[];
  counts: { all: number; mine: number; partner: number; ours: number };
  nearbyReminders: boolean;
}

export interface ReliveDayView {
  date: string;
  yearsAgo: number | null;
  memories: MapMemoryView[];
}

export interface PlaceHit {
  latitude: number;
  longitude: number;
  placeName: string | null;
  formattedAddress: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
}

export interface MapMemoryWrite {
  title: string;
  description?: string;
  visibility: MapVisibility;
  memoryDate: string;
  capturedAt?: string;
  latitude?: number | null;
  longitude?: number | null;
  altitude?: number;
  placeName?: string;
  formattedAddress?: string;
  city?: string;
  region?: string;
  country?: string;
  locationSource?: MapLocationSource;
  collection?: string;
  media?: Array<{
    mediaKey: string;
    mediaType?: 'photo' | 'video';
    capturedAt?: string;
    latitude?: number;
    longitude?: number;
    metadataAvailable?: boolean;
  }>;
  voiceMediaKey?: string;
  voiceDurationMs?: number;
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function text(value: unknown, what: string): string {
  return typeof value === 'string' ? value : fail(what);
}

function optionalText(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function optionalNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function readMedia(value: unknown): MapMediaView {
  if (!isRecord(value)) {
    return fail('memory media');
  }
  return {
    id: text(value.id, 'memory media'),
    url: optionalText(value.url),
    mediaType: value.mediaType === 'video' ? 'video' : 'photo',
    capturedAt: optionalText(value.capturedAt),
    latitude: optionalNumber(value.latitude),
    longitude: optionalNumber(value.longitude),
  };
}

export function readMapMemory(value: unknown): MapMemoryView {
  if (!isRecord(value)) {
    return fail('map memory');
  }
  const visibility = value.visibility;
  const ownership = value.ownership;
  if (
    visibility !== 'private' &&
    visibility !== 'partner' &&
    visibility !== 'shared'
  ) {
    return fail('memory visibility');
  }
  if (ownership !== 'mine' && ownership !== 'partner' && ownership !== 'ours') {
    return fail('memory ownership');
  }
  const source = value.locationSource;
  return {
    id: text(value.id, 'map memory'),
    title: text(value.title, 'map memory'),
    description: optionalText(value.description),
    visibility,
    ownership,
    mine: value.mine === true,
    canEdit: value.canEdit === true,
    memoryDate: text(value.memoryDate, 'memory date'),
    capturedAt: optionalText(value.capturedAt),
    latitude: optionalNumber(value.latitude),
    longitude: optionalNumber(value.longitude),
    altitude: optionalNumber(value.altitude),
    placeName: optionalText(value.placeName),
    formattedAddress: optionalText(value.formattedAddress),
    city: optionalText(value.city),
    region: optionalText(value.region),
    country: optionalText(value.country),
    locationSource:
      source === 'photo_exif' ||
      source === 'manual_selection' ||
      source === 'current_location' ||
      source === 'imported'
        ? source
        : null,
    collection: optionalText(value.collection),
    coverUrl: optionalText(value.coverUrl),
    media: Array.isArray(value.media) ? value.media.map(readMedia) : [],
    voiceUrl: optionalText(value.voiceUrl),
    voiceDurationMs: optionalNumber(value.voiceDurationMs),
    source: value.source === 'moment' ? 'moment' : 'map',
    momentId: optionalText(value.momentId),
    createdAt: text(value.createdAt, 'map memory'),
    updatedAt: text(value.updatedAt, 'map memory'),
  };
}

export function readMapMemoryDetail(value: unknown): MapMemoryDetailView {
  const memory = readMapMemory(value);
  const related =
    isRecord(value) && Array.isArray(value.related)
      ? value.related.map(readMapMemory)
      : [];
  return { ...memory, related };
}

export function readJourney(value: unknown): MapJourneyView {
  if (!isRecord(value)) {
    return fail('journey');
  }
  return {
    id: text(value.id, 'journey'),
    title: text(value.title, 'journey'),
    description: optionalText(value.description),
    mine: value.mine === true,
    stops: Array.isArray(value.stops) ? value.stops.map(readMapMemory) : [],
    createdAt: text(value.createdAt, 'journey'),
  };
}

export function readMemoryMapBoard(value: unknown): MemoryMapBoardView {
  if (!isRecord(value) || !isRecord(value.counts)) {
    return fail('memory map');
  }
  return {
    memories: Array.isArray(value.memories)
      ? value.memories.map(readMapMemory)
      : fail('memory map'),
    journeys: Array.isArray(value.journeys)
      ? value.journeys.map(readJourney)
      : [],
    counts: {
      all: typeof value.counts.all === 'number' ? value.counts.all : 0,
      mine: typeof value.counts.mine === 'number' ? value.counts.mine : 0,
      partner:
        typeof value.counts.partner === 'number' ? value.counts.partner : 0,
      ours: typeof value.counts.ours === 'number' ? value.counts.ours : 0,
    },
    nearbyReminders: value.nearbyReminders === true,
  };
}

export function readReliveDay(value: unknown): ReliveDayView {
  if (!isRecord(value)) {
    return fail('relive day');
  }
  return {
    date: text(value.date, 'relive day'),
    yearsAgo: optionalNumber(value.yearsAgo),
    memories: Array.isArray(value.memories)
      ? value.memories.map(readMapMemory)
      : [],
  };
}

export function readPlaceHit(value: unknown): PlaceHit {
  if (!isRecord(value)) {
    return fail('place');
  }
  const latitude = optionalNumber(value.latitude);
  const longitude = optionalNumber(value.longitude);
  if (latitude === null || longitude === null) {
    return fail('place');
  }
  return {
    latitude,
    longitude,
    placeName: optionalText(value.placeName),
    formattedAddress: optionalText(value.formattedAddress),
    city: optionalText(value.city),
    region: optionalText(value.region),
    country: optionalText(value.country),
  };
}

export function readPlaceHits(value: unknown): PlaceHit[] {
  return Array.isArray(value) ? value.map(readPlaceHit) : fail('place list');
}

export function filterMemories(
  memories: MapMemoryView[],
  filter: MapFilter,
): MapMemoryView[] {
  if (filter === 'all') {
    return memories;
  }
  return memories.filter(memory => memory.ownership === filter);
}

export function locatedMemories(
  memories: MapMemoryView[],
): Array<MapMemoryView & { latitude: number; longitude: number }> {
  return memories.filter(
    (
      memory,
    ): memory is MapMemoryView & { latitude: number; longitude: number } =>
      memory.latitude !== null && memory.longitude !== null,
  );
}

export function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const next = [...items];
  const target = index + direction;
  if (
    index < 0 ||
    target < 0 ||
    index >= next.length ||
    target >= next.length
  ) {
    return next;
  }
  const current = next[index]!;
  next[index] = next[target]!;
  next[target] = current;
  return next;
}

export function groupTimeline(
  memories: MapMemoryView[],
): Array<{ month: string; memories: MapMemoryView[] }> {
  const groups = new Map<string, MapMemoryView[]>();
  const ordered = [...memories].sort((a, b) =>
    a.memoryDate < b.memoryDate ? 1 : -1,
  );
  for (const memory of ordered) {
    const month = memory.memoryDate.slice(0, 7);
    const list = groups.get(month) ?? [];
    list.push(memory);
    groups.set(month, list);
  }
  return [...groups.entries()].map(([month, items]) => ({
    month,
    memories: items,
  }));
}
