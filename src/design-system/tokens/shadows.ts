import { Platform, type ViewStyle } from 'react-native';

export interface Elevation {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
}

function elevation(level: number): Elevation {
  return Platform.select<Elevation>({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: level },
      shadowOpacity: 0.08 + level * 0.02,
      shadowRadius: level * 2,
      elevation: 0,
    },
    default: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: level,
    },
  }) as Elevation;
}

export const Shadows = {
  none: elevation(0),
  sm: elevation(1),
  md: elevation(3),
  lg: elevation(6),
} as const;

export type ShadowToken = keyof typeof Shadows;

export function shadowStyle(token: ShadowToken): ViewStyle {
  return Shadows[token];
}
