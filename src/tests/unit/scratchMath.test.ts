import {
  estimateScratchPercent,
  interpolateSegment,
  shouldRevealScratch,
  strokeToPath,
} from '../../features/couple/model/scratchMath';

/** Zig-zag strokes that sweep the whole canvas like a thorough finger would. */
function fullCoverageStrokes(width: number, height: number) {
  const strokes = [];
  for (let y = 14; y < height; y += 28) {
    const row = [];
    for (let x = 6; x <= width; x += 10) {
      row.push({ x, y });
    }
    strokes.push(row);
  }
  return strokes;
}

describe('interpolateSegment', () => {
  it('returns just the target for short hops', () => {
    expect(interpolateSegment({ x: 0, y: 0 }, { x: 5, y: 0 })).toEqual([
      { x: 5, y: 0 },
    ]);
  });

  it('spaces long segments at most the step apart', () => {
    const points = interpolateSegment({ x: 0, y: 0 }, { x: 100, y: 0 }, 12);
    expect(points.length).toBeGreaterThan(1);
    expect(points[points.length - 1]).toEqual({ x: 100, y: 0 });
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1] as { x: number; y: number };
      const curr = points[i] as { x: number; y: number };
      expect(Math.hypot(curr.x - prev.x, curr.y - prev.y)).toBeLessThanOrEqual(
        12.5,
      );
    }
  });
});

describe('strokeToPath', () => {
  it('renders empty, tap and drag strokes', () => {
    expect(strokeToPath([])).toBe('');
    expect(strokeToPath([{ x: 3, y: 4 }])).toBe('M 3 4 L 3 4');
    expect(
      strokeToPath([
        { x: 0, y: 0 },
        { x: 10, y: 5 },
        { x: 20, y: 5 },
      ]),
    ).toBe('M 0 0 L 10 5 L 20 5');
  });
});

describe('estimateScratchPercent', () => {
  it('reports zero for untouched or malformed canvases', () => {
    expect(estimateScratchPercent([], 300, 200)).toBe(0);
    expect(estimateScratchPercent([[]], 300, 200)).toBe(0);
    expect(estimateScratchPercent([[{ x: 10, y: 10 }]], 0, 200)).toBe(0);
  });

  it('reports a small percent for a single tap', () => {
    const percent = estimateScratchPercent([[{ x: 150, y: 100 }]], 300, 200);
    expect(percent).toBeGreaterThan(0);
    expect(percent).toBeLessThanOrEqual(8);
  });

  it('reports near-full coverage for a thorough zig-zag', () => {
    const percent = estimateScratchPercent(
      fullCoverageStrokes(320, 220),
      320,
      220,
    );
    expect(percent).toBeGreaterThanOrEqual(95);
  });

  it('reports roughly half for one scrubbed half', () => {
    const strokes = [];
    for (let y = 14; y < 220; y += 28) {
      const row = [];
      for (let x = 6; x <= 160; x += 10) {
        row.push({ x, y });
      }
      strokes.push(row);
    }
    const percent = estimateScratchPercent(strokes, 320, 220);
    expect(percent).toBeGreaterThanOrEqual(42);
    expect(percent).toBeLessThanOrEqual(60);
  });
});

describe('shouldRevealScratch', () => {
  it('reveals at half the foil and not before', () => {
    expect(shouldRevealScratch(49)).toBe(false);
    expect(shouldRevealScratch(50)).toBe(true);
    expect(shouldRevealScratch(100)).toBe(true);
  });
});
