export const Breakpoints = {
  smallPhone: 0,
  phone: 360,
  largePhone: 430,
  tablet: 768,
  largeTablet: 1024,
} as const;

export type ScreenBreakpoint = keyof typeof Breakpoints;
