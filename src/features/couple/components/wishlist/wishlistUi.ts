import { AppError, toUserMessage } from '../../../../core/errors/AppError';
import type { Theme } from '../../../../design-system/themes/types';
import type {
  WishCategory,
  WishReaction,
  WishStatus,
} from '../../model/wishlist';

export const CATEGORY_TINT: Record<
  WishCategory,
  { light: string; dark: string; accent: string; ink: string; emoji: string }
> = {
  places: {
    light: '#E7F3EA',
    dark: '#24382C',
    accent: '#4F9D70',
    ink: '#215438',
    emoji: '🗺️',
  },
  experiences: {
    light: '#FDEBD8',
    dark: '#4A3220',
    accent: '#E8834A',
    ink: '#7D3B14',
    emoji: '✨',
  },
  things: {
    light: '#FAE0E4',
    dark: '#46262E',
    accent: '#E5688C',
    ink: '#7D2743',
    emoji: '🎁',
  },
  future: {
    light: '#E8E4FB',
    dark: '#2E2A4A',
    accent: '#7D5CE0',
    ink: '#3C277A',
    emoji: '🏡',
  },
};

/** Title ideas each category has under wishlist.ideas. */
export const DREAM_IDEA_KEYS = ['one', 'two', 'three', 'four'] as const;

export const REACTION_GLYPH: Record<WishReaction, string> = {
  love: '❤️',
  emotional: '🥹',
  excited: '🔥',
  want: '😍',
  dreamy: '✨',
};

export function categoryTint(theme: Theme, category: WishCategory): string {
  return theme.mode === 'dark'
    ? CATEGORY_TINT[category].dark
    : CATEGORY_TINT[category].light;
}

export function statusTone(
  theme: Theme,
  status: WishStatus,
): { background: string; color: string } {
  if (status === 'completed') {
    return {
      background: theme.mode === 'dark' ? '#1E3A2A' : '#E5F4EA',
      color: theme.mode === 'dark' ? '#8ED9A8' : '#2F6B45',
    };
  }
  if (status === 'in_progress') {
    return {
      background: theme.mode === 'dark' ? '#3A2A55' : '#EDE4FC',
      color: theme.colors.primary,
    };
  }
  if (status === 'planning') {
    return {
      background: theme.mode === 'dark' ? '#4A3220' : '#FDEBD8',
      color: theme.mode === 'dark' ? '#F0C49A' : '#8A4B1F',
    };
  }
  return {
    background: theme.mode === 'dark' ? '#2A2A32' : '#F4EEE8',
    color: theme.colors.textSecondary,
  };
}

export function wishlistErrorText(error: unknown, fallback: string): string {
  return error instanceof AppError ? toUserMessage(error) : fallback;
}

export function ymd(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseYmd(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}
