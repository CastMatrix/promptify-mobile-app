import type { Point, Stroke } from './types';

export const DOODLE_COLORS = [
  '#FF6B6B',
  '#FFD166',
  '#8E54F8',
  '#2C2420',
  '#F7F1EA',
  '#60A5FA',
] as const;

export const BRUSH_SIZES = [3, 6, 12] as const;

export function strokeViewBox(strokes: Stroke[]): string {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const stroke of strokes) {
    for (const point of stroke.points) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }
  }
  if (!Number.isFinite(minX)) {
    return '0 0 240 180';
  }
  const pad = 16;
  const width = Math.max(32, maxX - minX + pad * 2);
  const height = Math.max(32, maxY - minY + pad * 2);
  return `${minX - pad} ${minY - pad} ${width} ${height}`;
}

export function strokeToPath(points: Point[]): string {
  const first = points[0];
  if (!first) {
    return '';
  }
  const rest = points
    .slice(1)
    .map(point => `L ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(' ');
  return `M ${first.x.toFixed(1)} ${first.y.toFixed(1)} ${rest}`;
}

export function createStroke(
  color: string,
  width: number,
  points: Point[],
): Stroke {
  return {
    id: `stroke-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    color,
    width,
    points,
  };
}

/** A small heart so the widget has something to show before the first sketch. */
export function seedHeart(): Stroke {
  const points: Point[] = [
    { x: 120, y: 78 },
    { x: 96, y: 58 },
    { x: 72, y: 62 },
    { x: 64, y: 86 },
    { x: 78, y: 112 },
    { x: 120, y: 148 },
    { x: 162, y: 112 },
    { x: 176, y: 86 },
    { x: 168, y: 62 },
    { x: 144, y: 58 },
    { x: 120, y: 78 },
  ];
  return { id: 'seed-heart', color: '#FF6B6B', width: 6, points };
}
