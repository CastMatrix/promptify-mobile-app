import {
  getContentMaxWidth,
  getGridColumns,
  getResponsiveFontSize,
  getResponsiveSpacing,
  getScreenBreakpoint,
} from '../../shared/utils/responsive';

describe('responsive layout', () => {
  it('classifies phone, tablet, and large tablet widths', () => {
    expect(getScreenBreakpoint(320)).toBe('smallPhone');
    expect(getScreenBreakpoint(390)).toBe('phone');
    expect(getScreenBreakpoint(800)).toBe('tablet');
    expect(getScreenBreakpoint(1200)).toBe('largeTablet');
  });

  it('caps font scaling and widens spacing on tablets', () => {
    expect(getResponsiveFontSize(16, 390, 2)).toBeLessThanOrEqual(26);
    expect(getResponsiveSpacing(16, 800)).toBe(20);
    expect(getContentMaxWidth(1200)).toBe(960);
    expect(getGridColumns(1200)).toBe(3);
  });
});
