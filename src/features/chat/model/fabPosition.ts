/** Where the floating chat button sits, and how it stays on screen. */

export const FAB_SIZE = 56;
/** Lift above the bottom tab bar for the untouched default spot. */
export const FAB_TAB_BAR_CLEARANCE = 72;
/** Movement under this still counts as a tap, not a drag. */
export const FAB_TAP_SLOP = 8;

export interface FabPoint {
  x: number;
  y: number;
}

export interface FabWindow {
  width: number;
  height: number;
  /** Safe-area insets; the button never parks under the notch or gesture bar. */
  topInset: number;
  bottomInset: number;
  /** Gap kept between the button and every screen edge. */
  margin: number;
}

export interface FabBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export function fabBounds(window: FabWindow): FabBounds {
  return {
    minX: window.margin,
    maxX: Math.max(window.margin, window.width - FAB_SIZE - window.margin),
    minY: window.topInset + window.margin,
    maxY: Math.max(
      window.topInset + window.margin,
      window.height - window.bottomInset - FAB_SIZE - window.margin,
    ),
  };
}

/** Bottom-right, floating just above the tab bar, until the user moves it. */
export function defaultFabPosition(window: FabWindow): FabPoint {
  const bounds = fabBounds(window);
  return clampFabPosition(
    {
      x: window.width - FAB_SIZE - window.margin,
      y: window.height - window.bottomInset - FAB_TAB_BAR_CLEARANCE - FAB_SIZE,
    },
    bounds,
  );
}

export function clampFabPosition(point: FabPoint, bounds: FabBounds): FabPoint {
  return {
    x: Math.min(bounds.maxX, Math.max(bounds.minX, point.x)),
    y: Math.min(bounds.maxY, Math.max(bounds.minY, point.y)),
  };
}

/** Reads the saved spot. Anything malformed falls back to the default. */
export function parseFabPosition(raw: string | undefined): FabPoint | null {
  if (!raw) {
    return null;
  }
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') {
      return null;
    }
    const { x, y } = value as { x?: unknown; y?: unknown };
    if (typeof x !== 'number' || typeof y !== 'number') {
      return null;
    }
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return null;
    }
    return { x, y };
  } catch {
    return null;
  }
}
