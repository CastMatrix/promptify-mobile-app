import { Platform } from 'react-native';

import type { MomentCategory } from '../../model/moment';

export const HAND_REGULAR = 'Caveat-Regular';
export const HAND_BOLD = 'Caveat-Bold';
export const JOURNAL_SERIF = Platform.OS === 'ios' ? 'Georgia' : 'serif';

export interface CategoryLook {
  emoji: string;
  sky: string;
  ground: string;
  accent: string;
  ink: string;
}

/** Pastel scenes read the same on the light and dark themes. */
export const CATEGORY_LOOK: Record<MomentCategory, CategoryLook> = {
  first: {
    emoji: '💋',
    sky: '#FFE1E6',
    ground: '#FFC2CC',
    accent: '#F0637D',
    ink: '#6B2435',
  },
  celebration: {
    emoji: '🎉',
    sky: '#FFF0CC',
    ground: '#FFDD94',
    accent: '#F29A2E',
    ink: '#6A4310',
  },
  little: {
    emoji: '🌼',
    sky: '#E3F5DF',
    ground: '#BFE5B8',
    accent: '#58A65C',
    ink: '#264D2A',
  },
  adventure: {
    emoji: '🧭',
    sky: '#DDF1FB',
    ground: '#A9D8EE',
    accent: '#3A93BF',
    ink: '#173F55',
  },
  loveNote: {
    emoji: '💌',
    sky: '#F0E5FF',
    ground: '#D8C1FA',
    accent: '#8E54F8',
    ink: '#3F2473',
  },
  unexpected: {
    emoji: '🎁',
    sky: '#FFE6D8',
    ground: '#FFC7AC',
    accent: '#EC6F43',
    ink: '#682C14',
  },
};

/** How many title ideas each category has under specialMoment.ideas. */
export const TITLE_IDEA_KEYS = ['one', 'two', 'three', 'four'] as const;

export const STICKERS = [
  '❤️',
  '✨',
  '🌸',
  '🦋',
  '🌙',
  '☀️',
  '🌊',
  '🍃',
  '⭐',
  '🎀',
  '🧸',
  '☕',
  '🎈',
  '🍰',
  '✈️',
  '📷',
] as const;

export const REACTIONS = ['❤️', '🥹', '😂', '😍', '🤗'] as const;
