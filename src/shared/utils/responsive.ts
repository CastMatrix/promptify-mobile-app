import {
  Breakpoints,
  type ScreenBreakpoint,
} from '../../design-system/tokens/breakpoints';
import { Dimensions } from '../../design-system/tokens/dimensions';

const REFERENCE_WIDTH = 390;
const MIN_SCALE = 0.9;
const MAX_SCALE = 1.15;
const MAX_FONT_SCALE = 1.4;

export function getScreenBreakpoint(width: number): ScreenBreakpoint {
  if (width >= Breakpoints.largeTablet) {
    return 'largeTablet';
  }
  if (width >= Breakpoints.tablet) {
    return 'tablet';
  }
  if (width >= Breakpoints.largePhone) {
    return 'largePhone';
  }
  if (width >= Breakpoints.phone) {
    return 'phone';
  }
  return 'smallPhone';
}

function widthScale(width: number): number {
  return Math.min(Math.max(width / REFERENCE_WIDTH, MIN_SCALE), MAX_SCALE);
}

/** Scales a layout size modestly. Touch targets should use Dimensions.touchTarget instead. */
export function getResponsiveSize(size: number, width: number): number {
  return Math.round(size * widthScale(width));
}

export function getResponsiveFontSize(
  size: number,
  width: number,
  fontScale = 1,
): number {
  const cappedFontScale = Math.min(Math.max(fontScale, 1), MAX_FONT_SCALE);
  return Math.round(getResponsiveSize(size, width) * cappedFontScale);
}

export function getResponsiveSpacing(spacing: number, width: number): number {
  if (width >= Breakpoints.tablet) {
    return Math.round(spacing * 1.25);
  }
  if (width < Breakpoints.phone) {
    return Math.round(spacing * 0.9);
  }
  return spacing;
}

export function getContentMaxWidth(width: number): number {
  if (width >= Breakpoints.largeTablet) {
    return Dimensions.contentMaxWidth.largeTablet;
  }
  if (width >= Breakpoints.tablet) {
    return Dimensions.contentMaxWidth.tablet;
  }
  return Math.min(width, Dimensions.contentMaxWidth.phone);
}

export function getGridColumns(width: number): number {
  if (width >= Breakpoints.largeTablet) {
    return 3;
  }
  if (width >= Breakpoints.tablet) {
    return 2;
  }
  return 1;
}

export function getHorizontalPadding(width: number): number {
  if (width >= Breakpoints.tablet) {
    return 32;
  }
  if (width < Breakpoints.phone) {
    return 12;
  }
  return 16;
}
