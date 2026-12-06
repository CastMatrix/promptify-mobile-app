import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import {
  getContentMaxWidth,
  getGridColumns,
  getHorizontalPadding,
  getResponsiveFontSize,
  getResponsiveSize,
  getResponsiveSpacing,
  getScreenBreakpoint,
} from '../utils/responsive';

export function useResponsive() {
  const { width, height, fontScale } = useWindowDimensions();

  return useMemo(
    () => ({
      width,
      height,
      fontScale,
      isLandscape: width > height,
      breakpoint: getScreenBreakpoint(width),
      contentMaxWidth: getContentMaxWidth(width),
      columns: getGridColumns(width),
      horizontalPadding: getHorizontalPadding(width),
      size: (value: number) => getResponsiveSize(value, width),
      fontSize: (value: number) =>
        getResponsiveFontSize(value, width, fontScale),
      spacing: (value: number) => getResponsiveSpacing(value, width),
    }),
    [fontScale, height, width],
  );
}
