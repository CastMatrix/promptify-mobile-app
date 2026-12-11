import {
  FAB_SIZE,
  clampFabPosition,
  defaultFabPosition,
  fabBounds,
  parseFabPosition,
} from '../../features/chat/model/fabPosition';

const window = {
  width: 390,
  height: 844,
  topInset: 47,
  bottomInset: 34,
  margin: 8,
};

describe('floating chat button position', () => {
  it('defaults to bottom-right, just above the tab bar', () => {
    expect(defaultFabPosition(window)).toEqual({
      x: 390 - FAB_SIZE - 8,
      y: 844 - 34 - 72 - FAB_SIZE,
    });
  });

  it('keeps a dropped button fully on screen', () => {
    const bounds = fabBounds(window);
    expect(clampFabPosition({ x: -100, y: -100 }, bounds)).toEqual({
      x: bounds.minX,
      y: bounds.minY,
    });
    expect(clampFabPosition({ x: 9999, y: 9999 }, bounds)).toEqual({
      x: bounds.maxX,
      y: bounds.maxY,
    });
    expect(bounds.maxX + FAB_SIZE + window.margin).toBe(window.width);
  });

  it('parses a saved spot and rejects junk', () => {
    expect(parseFabPosition('{"x":120,"y":240}')).toEqual({ x: 120, y: 240 });
    expect(parseFabPosition(undefined)).toBeNull();
    expect(parseFabPosition('not json')).toBeNull();
    expect(parseFabPosition('{"x":"left","y":240}')).toBeNull();
    expect(parseFabPosition('{"x":120}')).toBeNull();
  });
});
