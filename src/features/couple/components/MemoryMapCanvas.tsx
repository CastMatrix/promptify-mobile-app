import { useMemo, useRef, useState } from 'react';
import {
  Image,
  PanResponder,
  Pressable,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import {
  TILE_SIZE,
  clampZoom,
  clusterPoints,
  latToY,
  lonToX,
  project,
  unproject,
  type MapCamera,
} from '../model/memoryMapMath';
import type { MapMemoryView, MapOwnership } from '../model/memoryMap';

const TILE_URL = 'https://tile.openstreetmap.org';

export function MemoryMapCanvas({
  memories,
  camera,
  onCamera,
  onPressMemory,
  onLongPress,
  journeyLine,
}: {
  memories: Array<MapMemoryView & { latitude: number; longitude: number }>;
  camera: MapCamera;
  onCamera: (camera: MapCamera) => void;
  onPressMemory: (memoryId: string) => void;
  onLongPress?: (latitude: number, longitude: number) => void;
  journeyLine?: Array<{ latitude: number; longitude: number }>;
}) {
  const theme = useTheme();
  const [size, setSize] = useState({ width: 1, height: 1 });
  const cameraRef = useRef(camera);
  cameraRef.current = camera;
  const drag = useRef({ x: 0, y: 0 });

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) + Math.abs(gesture.dy) > 4,
        onPanResponderGrant: () => {
          drag.current = { x: 0, y: 0 };
        },
        onPanResponderMove: (_, gesture) => {
          const current = cameraRef.current;
          const dx = gesture.dx - drag.current.x;
          const dy = gesture.dy - drag.current.y;
          drag.current = { x: gesture.dx, y: gesture.dy };
          const cx = lonToX(current.longitude, current.zoom) - dx;
          const cy = latToY(current.latitude, current.zoom) - dy;
          onCamera({
            zoom: current.zoom,
            longitude: (cx / (TILE_SIZE * 2 ** current.zoom)) * 360 - 180,
            latitude: yFrom(cy, current.zoom),
          });
        },
      }),
    [onCamera],
  );

  const clusters = clusterPoints(memories, camera, size.width, size.height);
  const tiles = visibleTiles(camera, size.width, size.height);

  return (
    <View
      onLayout={(event: LayoutChangeEvent) => {
        setSize({
          width: event.nativeEvent.layout.width,
          height: event.nativeEvent.layout.height,
        });
      }}
      style={{ flex: 1, overflow: 'hidden', backgroundColor: '#d9e4ea' }}
      {...pan.panHandlers}
    >
      {tiles.map(tile => (
        <Image
          key={`${tile.z}-${tile.x}-${tile.y}`}
          source={{
            uri: `${TILE_URL}/${tile.z}/${tile.x}/${tile.y}.png`,
            headers: { 'User-Agent': 'Promptify/1.0 (couple-app)' },
          }}
          style={{
            position: 'absolute',
            left: tile.left,
            top: tile.top,
            width: TILE_SIZE,
            height: TILE_SIZE,
          }}
        />
      ))}
      {journeyLine && journeyLine.length > 1
        ? journeyLine.slice(1).map((point, index) => {
            const from = journeyLine[index]!;
            const a = project(
              from.latitude,
              from.longitude,
              camera,
              size.width,
              size.height,
            );
            const b = project(
              point.latitude,
              point.longitude,
              camera,
              size.width,
              size.height,
            );
            const length = Math.hypot(b.x - a.x, b.y - a.y);
            const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
            return (
              <View
                key={`leg-${index}`}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: a.x,
                  top: a.y,
                  width: length,
                  height: 3,
                  backgroundColor: theme.colors.primary,
                  transform: [{ rotate: `${angle}deg` }],
                }}
              />
            );
          })
        : null}
      {clusters.map(cluster => {
        const spot = project(
          cluster.latitude,
          cluster.longitude,
          camera,
          size.width,
          size.height,
        );
        const first = cluster.items[0]!;
        if (cluster.items.length > 1) {
          return (
            <Pressable
              key={cluster.id}
              onPress={() =>
                onCamera({
                  ...camera,
                  latitude: cluster.latitude,
                  longitude: cluster.longitude,
                  zoom: clampZoom(camera.zoom + 1),
                })
              }
              style={{
                position: 'absolute',
                left: spot.x - 22,
                top: spot.y - 22,
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: theme.colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
                ...theme.shadows.sm,
              }}
            >
              <AppText variant="label">{String(cluster.items.length)}</AppText>
            </Pressable>
          );
        }
        return (
          <Pressable
            key={first.id}
            onPress={() => onPressMemory(first.id)}
            style={{
              position: 'absolute',
              left: spot.x - 22,
              top: spot.y - 22,
              width: 44,
              height: 44,
              borderRadius: 16,
              overflow: 'hidden',
              borderWidth: 2,
              borderColor: markerColor(first.ownership, theme.colors.primary),
              backgroundColor: theme.colors.surface,
              ...theme.shadows.sm,
            }}
          >
            {first.coverUrl ? (
              <Image
                source={{ uri: first.coverUrl }}
                style={{ width: '100%', height: '100%' }}
              />
            ) : (
              <View
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppText variant="caption">
                  {ownershipGlyph(first.ownership)}
                </AppText>
              </View>
            )}
          </Pressable>
        );
      })}
      <View
        style={{
          position: 'absolute',
          right: 12,
          bottom: 120,
          gap: 8,
        }}
      >
        <ZoomButton
          label="+"
          onPress={() =>
            onCamera({ ...camera, zoom: clampZoom(camera.zoom + 1) })
          }
        />
        <ZoomButton
          label="−"
          onPress={() =>
            onCamera({ ...camera, zoom: clampZoom(camera.zoom - 1) })
          }
        />
      </View>
      {onLongPress ? (
        <Pressable
          onPress={event => {
            const next = unproject(
              event.nativeEvent.locationX,
              event.nativeEvent.locationY,
              camera,
              size.width,
              size.height,
            );
            onLongPress(next.latitude, next.longitude);
          }}
          style={{
            position: 'absolute',
            top: 0,
            right: 56,
            bottom: 0,
            left: 0,
          }}
        />
      ) : null}
    </View>
  );
}

function ZoomButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: theme.colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        ...theme.shadows.sm,
      }}
    >
      <AppText variant="title">{label}</AppText>
    </Pressable>
  );
}

function markerColor(ownership: MapOwnership, primary: string): string {
  if (ownership === 'ours') {
    return primary;
  }
  if (ownership === 'partner') {
    return '#7C6A9A';
  }
  return '#3F6F5B';
}

function ownershipGlyph(ownership: MapOwnership): string {
  if (ownership === 'ours') {
    return 'Us';
  }
  if (ownership === 'partner') {
    return 'You+';
  }
  return 'Me';
}

function yFrom(y: number, zoom: number): number {
  const n = Math.PI - (2 * Math.PI * y) / (TILE_SIZE * 2 ** zoom);
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

function visibleTiles(
  camera: MapCamera,
  width: number,
  height: number,
): Array<{ z: number; x: number; y: number; left: number; top: number }> {
  const z = Math.round(camera.zoom);
  const cx = lonToX(camera.longitude, z);
  const cy = latToY(camera.latitude, z);
  const minX = Math.floor((cx - width / 2) / TILE_SIZE);
  const maxX = Math.floor((cx + width / 2) / TILE_SIZE);
  const minY = Math.floor((cy - height / 2) / TILE_SIZE);
  const maxY = Math.floor((cy + height / 2) / TILE_SIZE);
  const max = 2 ** z;
  const tiles = [];
  for (let x = minX; x <= maxX; x += 1) {
    for (let y = minY; y <= maxY; y += 1) {
      if (y < 0 || y >= max) {
        continue;
      }
      const wrappedX = ((x % max) + max) % max;
      tiles.push({
        z,
        x: wrappedX,
        y,
        left: x * TILE_SIZE - cx + width / 2,
        top: y * TILE_SIZE - cy + height / 2,
      });
    }
  }
  return tiles;
}
