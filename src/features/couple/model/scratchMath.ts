/**
 * Pure geometry for the finger-scratch canvas. The screen renders each
 * stroke as a thick round-capped polyline erased from the foil mask; the
 * percent estimate below mirrors that brush (discs of BRUSH_RADIUS along
 * every sampled point) so the number the couple sees matches what their
 * fingers actually rubbed away.
 */

export interface ScratchPoint {
  x: number;
  y: number;
}

/** Half the brush width: the foil strokes are drawn this wide on each side. */
export const SCRATCH_BRUSH_RADIUS = 26;
/** Finger positions closer than this after interpolation are coalesced. */
export const SCRATCH_SAMPLE_STEP = 12;
/** Grid pitch for the coverage estimate (cells are tested at their centre). */
export const SCRATCH_GRID_CELL = 16;
/** Mirrors the server rule: half the foil gone calls the reveal. */
export const SCRATCH_REVEAL_PERCENT = 50;

/** Interpolates evenly spaced points along a segment (both ends included). */
export function interpolateSegment(
  from: ScratchPoint,
  to: ScratchPoint,
  step: number = SCRATCH_SAMPLE_STEP,
): ScratchPoint[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= step) {
    return [to];
  }
  const segments = Math.ceil(distance / step);
  const points: ScratchPoint[] = [];
  for (let i = 1; i <= segments; i++) {
    const ratio = i / segments;
    points.push({ x: from.x + dx * ratio, y: from.y + dy * ratio });
  }
  return points;
}

/**
 * Builds the SVG path for one stroke. A single-point stroke (a tap with
 * no drag) becomes a zero-length round-capped segment so it still stamps
 * a dot of foil-sized ink.
 */
export function strokeToPath(points: readonly ScratchPoint[]): string {
  if (points.length === 0) {
    return '';
  }
  const first = points[0] as ScratchPoint;
  if (points.length === 1) {
    return `M ${first.x} ${first.y} L ${first.x} ${first.y}`;
  }
  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');
}

/**
 * Estimates the scratched percent by testing a fixed grid over the canvas:
 * a cell counts as rubbed when its centre lies within BRUSH_RADIUS of any
 * sampled stroke point. Returns a whole percent in 0..100.
 */
export function estimateScratchPercent(
  strokes: readonly (readonly ScratchPoint[])[],
  width: number,
  height: number,
  radius: number = SCRATCH_BRUSH_RADIUS,
  cell: number = SCRATCH_GRID_CELL,
): number {
  if (width <= 0 || height <= 0) {
    return 0;
  }
  const points: ScratchPoint[] = [];
  for (const stroke of strokes) {
    for (const point of stroke) {
      points.push(point);
    }
  }
  if (points.length === 0) {
    return 0;
  }
  const radiusSquared = radius * radius;
  let covered = 0;
  let total = 0;
  for (let gy = cell / 2; gy < height; gy += cell) {
    for (let gx = cell / 2; gx < width; gx += cell) {
      total += 1;
      for (const point of points) {
        const dx = point.x - gx;
        const dy = point.y - gy;
        if (dx * dx + dy * dy <= radiusSquared) {
          covered += 1;
          break;
        }
      }
    }
  }
  if (total === 0) {
    return 0;
  }
  return Math.min(100, Math.round((covered / total) * 100));
}

/** True once the rubbed percent is enough to reveal the surprise. */
export function shouldRevealScratch(percent: number): boolean {
  return percent >= SCRATCH_REVEAL_PERCENT;
}
