import {
  clipLivePoints,
  readCoDrawLive,
  readCoDrawView,
  toBoardPoint,
} from '../../features/couple/model/codraw';

describe('readCoDrawView', () => {
  it('reads shared strokes and drops malformed ones', () => {
    const view = readCoDrawView({
      hasPartner: true,
      partnerPresent: true,
      revision: 3,
      strokes: [
        {
          id: 'a',
          color: '#FF6B6B',
          width: 6,
          points: [{ x: 10, y: 20 }],
          mine: true,
        },
        { id: 'bad' },
      ],
    });
    expect(view.hasPartner).toBe(true);
    expect(view.partnerPresent).toBe(true);
    expect(view.revision).toBe(3);
    expect(view.strokes).toHaveLength(1);
    expect(view.strokes[0]?.mine).toBe(true);
  });

  it('rejects a non-record payload', () => {
    expect(() => readCoDrawView('canvas')).toThrow();
  });
});

describe('board helpers', () => {
  it('maps a touch onto the shared 0-1000 board', () => {
    expect(toBoardPoint(50, 25, 100, 100)).toEqual({ x: 500, y: 250 });
  });

  it('clips a long live stroke and keeps the last point', () => {
    const points = Array.from({ length: 200 }, (_, index) => ({
      x: index,
      y: index,
    }));
    const clipped = clipLivePoints(points, 80);
    expect(clipped.length).toBeLessThanOrEqual(80);
    expect(clipped[clipped.length - 1]).toEqual({ x: 199, y: 199 });
  });

  it('reads a live partner stroke', () => {
    expect(
      readCoDrawLive({
        color: '#8E54F8',
        width: 6,
        points: [{ x: 1, y: 2 }],
      }),
    ).toEqual({
      color: '#8E54F8',
      width: 6,
      points: [{ x: 1, y: 2 }],
    });
    expect(readCoDrawLive({})).toBeNull();
  });
});
