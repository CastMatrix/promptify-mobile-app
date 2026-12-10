// Generates the flat-style Lottie assets the Haptics screen floats away on
// tap. Run from the repo root: node scripts/gen-haptic-lottie.mjs
// Tweak the point sets / colors here and re-run to restyle every asset.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'src',
  'features',
  'couple',
  'assets',
  'lottie',
);
mkdirSync(outDir, { recursive: true });

const SIZE = 120;
const CENTER = SIZE / 2;
const round2 = n => Math.round(n * 100) / 100;

/** Closed Catmull-Rom spline through points, emitted as Lottie bezier offsets. */
function smoothClosed(points) {
  const count = points.length;
  const v = points.map(([x, y]) => [round2(x), round2(y)]);
  const i = [];
  const o = [];
  for (let idx = 0; idx < count; idx += 1) {
    const prev = points[(idx - 1 + count) % count];
    const next = points[(idx + 1) % count];
    const dx = (next[0] - prev[0]) / 6;
    const dy = (next[1] - prev[1]) / 6;
    i.push([round2(-dx), round2(-dy)]);
    o.push([round2(dx), round2(dy)]);
  }
  return { i, o, v, c: true };
}

/** Straight-segment path (sparkles, letter flap). */
function straight(points, closed) {
  return {
    i: points.map(() => [0, 0]),
    o: points.map(() => [0, 0]),
    v: points.map(([x, y]) => [round2(x), round2(y)]),
    c: closed,
  };
}

function fill(rgba) {
  return { ty: 'fl', c: { a: 0, k: rgba }, o: { a: 0, k: 100 }, r: 1, bm: 0 };
}

function stroke(rgba, width) {
  return {
    ty: 'st',
    c: { a: 0, k: rgba },
    o: { a: 0, k: 100 },
    w: { a: 0, k: width },
    lc: 2,
    lj: 2,
    bm: 0,
  };
}

function pathShape(points, { smooth = true, closed = true } = {}) {
  return {
    ty: 'sh',
    ks: { a: 0, k: smooth ? smoothClosed(points) : straight(points, closed) },
  };
}

function ellipse(cx, cy, w, h) {
  return {
    ty: 'el',
    p: { a: 0, k: [cx, cy] },
    s: { a: 0, k: [w, h] },
  };
}

function roundedRect(cx, cy, w, h, r) {
  return {
    ty: 'rc',
    p: { a: 0, k: [cx, cy] },
    r: { a: 0, k: r },
    s: { a: 0, k: [w, h] },
  };
}

const key = (t, s, ease = true) =>
  ease ? { i: { x: [0.3], y: [1] }, o: { x: [0.3], y: [0] }, t, s } : { t, s };

function transform({
  positions,
  scales,
  rotations = null,
  opacityFade = true,
}) {
  const ks = {
    o: {
      a: 1,
      k: opacityFade
        ? [key(0, [0]), key(8, [100]), key(44, [100]), key(60, [0], false)]
        : { a: 0, k: [100] },
    },
    r: rotations ? { a: 1, k: rotations } : { a: 0, k: 0 },
    p: { a: 1, k: positions },
    a: { a: 0, k: [CENTER, CENTER, 0] },
    s: { a: 1, k: scales },
  };
  return ks;
}

const rise = (fromY = 76, toY = 32) => ({
  positions: [key(0, [60, fromY, 0]), key(60, [60, toY, 0], false)],
  scales: [
    key(0, [35, 35, 100]),
    key(14, [108, 108, 100]),
    key(60, [100, 100, 100], false),
  ],
});

const fly = () => ({
  positions: [key(0, [36, 72, 0]), key(60, [88, 40, 0], false)],
  scales: [
    key(0, [45, 45, 100]),
    key(16, [105, 105, 100]),
    key(60, [100, 100, 100], false),
  ],
  rotations: [key(0, [-8]), key(60, [7], false)],
});

const pulse = () => ({
  positions: [key(0, [60, 68, 0]), key(60, [60, 44, 0], false)],
  scales: [
    key(0, [45, 45, 100]),
    key(8, [112, 112, 100]),
    key(16, [92, 92, 100]),
    key(26, [124, 124, 100]),
    key(42, [104, 104, 100]),
    key(60, [100, 100, 100], false),
  ],
});

function layer(name, shapes, ks) {
  return {
    ddd: 0,
    ind: 1,
    ty: 4,
    nm: name,
    sr: 1,
    ks,
    ao: 0,
    shapes,
    ip: 0,
    op: 60,
    st: 0,
    bm: 0,
  };
}

function doc(name, shapes, ks) {
  return {
    v: '5.7.4',
    fr: 60,
    ip: 0,
    op: 60,
    w: SIZE,
    h: SIZE,
    nm: name,
    ddd: 0,
    assets: [],
    layers: [layer(name, shapes, ks)],
  };
}

const HEART_POINTS = [
  [60, 42],
  [84, 27],
  [97, 52],
  [60, 98],
  [23, 52],
  [36, 27],
];

const PINK = [1, 0.35, 0.46, 1];
const WHITE = [1, 1, 1, 1];

const heartShapes = [pathShape(HEART_POINTS), fill(PINK)];

const assets = {
  'heartbeat.json': doc('heartbeat', heartShapes, transform(pulse())),
  'heart.json': doc('heart', heartShapes, transform(rise())),
  'kiss.json': doc(
    'kiss',
    [
      ellipse(60, 50, 66, 27),
      fill([0.95, 0.36, 0.49, 1]),
      ellipse(60, 68, 48, 22),
      fill([0.97, 0.48, 0.61, 1]),
      ellipse(46, 44, 15, 6),
      fill([1, 1, 1, 0.75]),
    ],
    transform(rise(78, 38)),
  ),
  'hug.json': doc(
    'hug',
    [
      pathShape(
        [
          [36, 30],
          [22, 58],
          [38, 90],
        ],
        { smooth: true, closed: false },
      ),
      stroke([1, 0.62, 0.49, 1], 11),
      pathShape(
        [
          [84, 30],
          [98, 58],
          [82, 90],
        ],
        { smooth: true, closed: false },
      ),
      stroke([1, 0.62, 0.49, 1], 11),
      pathShape(
        HEART_POINTS.map(([x, y]) => [
          60 + (x - 60) * 0.42,
          64 + (y - 62) * 0.42,
        ]),
      ),
      fill(PINK),
    ],
    transform(rise(74, 36)),
  ),
  'letter.json': doc(
    'letter',
    [
      roundedRect(60, 62, 58, 42, 7),
      fill(WHITE),
      pathShape(
        [
          [33, 45],
          [60, 66],
          [87, 45],
        ],
        { smooth: false, closed: false },
      ),
      stroke([1, 0.56, 0.64, 1], 4.5),
      pathShape(
        HEART_POINTS.map(([x, y]) => [
          60 + (x - 60) * 0.2,
          76 + (y - 62) * 0.2,
        ]),
      ),
      fill(PINK),
    ],
    transform(rise(76, 38)),
  ),
  'moon.json': doc(
    'moon',
    [
      pathShape([
        [84, 16],
        [42, 28],
        [29, 56],
        [40, 86],
        [84, 104],
        [63, 81],
        [53, 59],
        [63, 37],
      ]),
      fill([1, 0.82, 0.24, 1]),
      ellipse(92, 30, 10, 10),
      fill([1, 0.91, 0.66, 0.9]),
    ],
    transform(rise(74, 36)),
  ),
  'sparkle.json': doc(
    'sparkle',
    (() => {
      const star = [];
      for (let idx = 0; idx < 8; idx += 1) {
        const angle = -Math.PI / 2 + (idx * Math.PI) / 4;
        const radius = idx % 2 === 0 ? 36 : 10;
        star.push([
          60 + Math.cos(angle) * radius,
          60 + Math.sin(angle) * radius,
        ]);
      }
      return [
        pathShape(star, { smooth: false, closed: true }),
        fill([1, 0.79, 0.24, 1]),
        ellipse(88, 34, 9, 9),
        fill([1, 0.85, 0.45, 0.9]),
      ];
    })(),
    transform(rise(76, 38)),
  ),
  'dove.json': doc(
    'dove',
    [
      pathShape([
        [94, 54],
        [83, 41],
        [60, 22],
        [28, 13],
        [50, 45],
        [22, 58],
        [29, 76],
        [56, 84],
        [81, 73],
        [89, 63],
      ]),
      fill(WHITE),
      pathShape([
        [68, 37],
        [48, 22],
        [39, 40],
        [56, 54],
      ]),
      fill([0.86, 0.9, 0.95, 1]),
      ellipse(81, 52, 5, 5),
      fill([0.2, 0.25, 0.31, 1]),
    ],
    transform(fly()),
  ),
};

for (const [name, content] of Object.entries(assets)) {
  const target = join(outDir, name);
  writeFileSync(target, JSON.stringify(content));
  console.log(name, `${JSON.stringify(content).length} bytes`);
}
