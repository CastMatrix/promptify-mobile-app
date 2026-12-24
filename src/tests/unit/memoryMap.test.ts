import {
  parseJpegExif,
  parsePhotoExif,
} from '../../features/couple/media/photoExif';
import {
  filterMemories,
  groupTimeline,
  locatedMemories,
  readMemoryMapBoard,
  type MapMemoryView,
} from '../../features/couple/model/memoryMap';
import {
  clusterPoints,
  formatCoord,
  metersBetween,
  padBounds,
  project,
} from '../../features/couple/model/memoryMapMath';
import { moveItem } from '../../features/couple/model/memoryMap';

function memory(
  partial: Partial<MapMemoryView> & Pick<MapMemoryView, 'id' | 'title'>,
): MapMemoryView {
  return {
    description: null,
    visibility: 'shared',
    ownership: 'ours',
    mine: true,
    canEdit: true,
    memoryDate: '2026-12-24',
    capturedAt: null,
    latitude: 12.97,
    longitude: 77.59,
    altitude: null,
    placeName: 'Cubbon Park',
    formattedAddress: null,
    city: 'Bengaluru',
    region: null,
    country: 'India',
    locationSource: 'photo_exif',
    collection: null,
    coverUrl: null,
    media: [],
    voiceUrl: null,
    voiceDurationMs: null,
    createdAt: '2026-12-24T10:00:00.000Z',
    updatedAt: '2026-12-24T10:00:00.000Z',
    ...partial,
  };
}

describe('memory map model', () => {
  it('reads a board and keeps ownership labels', () => {
    const board = readMemoryMapBoard({
      memories: [memory({ id: '1', title: 'Park' })],
      journeys: [],
      counts: { all: 1, mine: 0, partner: 0, ours: 1 },
      nearbyReminders: false,
    });
    expect(board.counts.ours).toBe(1);
    expect(board.memories[0]?.ownership).toBe('ours');
  });

  it('filters mine partner and ours', () => {
    const items = [
      memory({ id: '1', title: 'Mine', ownership: 'mine' }),
      memory({ id: '2', title: 'Partner', ownership: 'partner' }),
      memory({ id: '3', title: 'Ours', ownership: 'ours' }),
    ];
    expect(filterMemories(items, 'mine')).toHaveLength(1);
    expect(filterMemories(items, 'partner')[0]?.title).toBe('Partner');
    expect(locatedMemories(items)).toHaveLength(3);
  });

  it('groups the timeline by original memory month', () => {
    const groups = groupTimeline([
      memory({ id: '1', title: 'Dec', memoryDate: '2026-12-24' }),
      memory({ id: '2', title: 'Nov', memoryDate: '2026-11-02' }),
    ]);
    expect(groups.map(group => group.month)).toEqual(['2026-12', '2026-11']);
  });
});

describe('memory map math', () => {
  it('projects a coordinate onto the camera center', () => {
    const camera = { latitude: 12.97, longitude: 77.59, zoom: 10 };
    const spot = project(12.97, 77.59, camera, 200, 100);
    expect(Math.round(spot.x)).toBe(100);
    expect(Math.round(spot.y)).toBe(50);
  });

  it('clusters nearby pins and formats coordinates', () => {
    const clusters = clusterPoints(
      [
        { id: 'a', latitude: 12.97, longitude: 77.59 },
        { id: 'b', latitude: 12.9701, longitude: 77.5901 },
      ],
      { latitude: 12.97, longitude: 77.59, zoom: 12 },
      300,
      300,
    );
    expect(clusters).toHaveLength(1);
    expect(formatCoord(12.9716, 77.5946)).toContain('N');
  });

  it('measures nearby distance and pads viewport bounds', () => {
    const meters = metersBetween(
      { latitude: 12.9716, longitude: 77.5946 },
      { latitude: 12.9717, longitude: 77.5946 },
    );
    expect(meters).toBeGreaterThan(5);
    expect(meters).toBeLessThan(20);
    expect(
      padBounds({ north: 13, south: 12, east: 78, west: 77 }).north,
    ).toBeGreaterThan(13);
  });
});

describe('journey order', () => {
  it('moves a stop up and down', () => {
    expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
  });
});

describe('photo exif', () => {
  it('returns empty metadata when the file is not a JPEG', () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47]).buffer;
    expect(parseJpegExif(png).hasGps).toBe(false);
    expect(parseJpegExif(png).metadataAvailable).toBe(false);
  });

  it('returns empty metadata for a PNG without an EXIF chunk', () => {
    const png = Uint8Array.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x00,
      0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
    ]).buffer;
    expect(parsePhotoExif(png).hasGps).toBe(false);
  });
});
