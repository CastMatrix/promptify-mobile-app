import { Platform, type TextStyle, type ViewStyle } from 'react-native';

import {
  BrandColors,
  NeutralColors,
} from '../../../design-system/tokens/colors';
import type { WidgetFont, WidgetFrame } from './types';

export const FRAME_CHOICES: {
  id: WidgetFrame;
  label: string;
  badge: string;
}[] = [
  { id: 'classic', label: 'Classic', badge: 'Classic' },
  { id: 'monsoon', label: 'Monsoon', badge: 'Monsoon' },
  { id: 'winter', label: 'Winter', badge: 'Winter' },
  { id: 'valentines', label: "Valentine's", badge: 'Valentine' },
  { id: 'diwali', label: 'Diwali', badge: 'Diwali' },
  { id: 'polaroid', label: 'Polaroid', badge: 'Polaroid' },
];

export const FONT_CHOICES: { id: WidgetFont; label: string }[] = [
  { id: 'sans', label: 'Clean Sans' },
  { id: 'handwritten', label: 'Handwritten' },
  { id: 'editorial', label: 'Editorial' },
];

export function frameChrome(
  frame: WidgetFrame,
  fallbackBorder: string,
): ViewStyle {
  if (frame === 'polaroid') {
    return {
      borderWidth: 10,
      borderBottomWidth: 36,
      borderColor: NeutralColors.white,
      borderRadius: 4,
    };
  }
  const borderColor =
    frame === 'monsoon'
      ? '#7EC8E3'
      : frame === 'winter'
      ? '#9BB8D3'
      : frame === 'valentines'
      ? BrandColors.primary
      : frame === 'diwali'
      ? BrandColors.secondary
      : fallbackBorder;
  return {
    borderWidth: frame === 'classic' ? 1 : 3,
    borderColor,
    borderRadius: 24,
  };
}

export function fontPreset(font: WidgetFont): TextStyle {
  if (font === 'handwritten') {
    return {
      fontFamily: Platform.OS === 'ios' ? 'Noteworthy' : 'cursive',
      fontStyle: 'italic',
    };
  }
  if (font === 'editorial') {
    return {
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      letterSpacing: 0.6,
    };
  }
  return {
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  };
}
