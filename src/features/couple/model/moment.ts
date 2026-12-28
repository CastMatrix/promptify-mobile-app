import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';

export type MomentMediaType = 'photo' | 'video';

export const MOMENT_CATEGORIES = [
  'first',
  'celebration',
  'little',
  'adventure',
  'loveNote',
  'unexpected',
] as const;
export type MomentCategory = (typeof MOMENT_CATEGORIES)[number];

export const MOMENT_TEMPLATES = ['polaroid', 'vintage', 'dreamy'] as const;
export type MomentTemplate = (typeof MOMENT_TEMPLATES)[number];

export const MAX_MOMENT_MEDIA = 8;
export const MAX_MOMENT_STICKERS = 6;

export interface MomentMedia {
  mediaType: MomentMediaType;
  url: string;
}

/** One keepsake moment from the shared vault; `mine` marks who saved it. */
export interface MomentViewItem {
  id: string;
  emoji: string;
  title: string;
  note: string | null;
  occasionRef: string;
  occasionLabel: string;
  occurredAt: string;
  mediaType: MomentMediaType | null;
  mediaUrl: string | null;
  category: MomentCategory;
  template: MomentTemplate;
  locationName: string | null;
  stickers: string[];
  media: MomentMedia[];
  favorite: boolean;
  partnerFavorite: boolean;
  myReaction: string | null;
  partnerReaction: string | null;
  myComment: string | null;
  partnerComment: string | null;
  mine: boolean;
  createdAt: string;
}

/** A couple-made occasion type (custom emoji + name) from the server. */
export interface CustomOccasionView {
  id: string;
  emoji: string;
  label: string;
  mine: boolean;
}

/** Shared moments vault view, mirroring the backend view. */
export interface MomentsView {
  moments: MomentViewItem[];
  occasions: CustomOccasionView[];
}

/** Moments saved before categories existed are filed by their old occasion. */
const OCCASION_CATEGORY: Record<string, MomentCategory> = {
  anniversary: 'celebration',
  birthday: 'celebration',
  trip: 'adventure',
  first: 'first',
};

export function categoryFor(
  category: unknown,
  occasionRef: string,
): MomentCategory {
  return (
    MOMENT_CATEGORIES.find(option => option === category) ??
    OCCASION_CATEGORY[occasionRef] ??
    'little'
  );
}

/** Favourites lead, then moments with a photo; the list is newest first. */
export function pickFeatured(moments: MomentViewItem[]): MomentViewItem | null {
  const rank = (item: MomentViewItem) =>
    (item.favorite ? 2 : 0) +
    (item.partnerFavorite ? 2 : 0) +
    (firstPhoto(item) ? 1 : 0);
  return moments.reduce<MomentViewItem | null>(
    (best, item) => (!best || rank(item) > rank(best) ? item : best),
    null,
  );
}

export function firstPhoto(item: MomentViewItem): string | null {
  return item.media.find(media => media.mediaType === 'photo')?.url ?? null;
}

/** Breaks a story into lines short enough to appear one at a time. */
export function storyLines(note: string | null): string[] {
  return (note ?? '')
    .split(/\n+|(?<=[.!?。！？।])\s+/)
    .map(line => line.trim())
    .filter(line => line.length > 0);
}

export interface ReliveFrame {
  photo: string | null;
  line: string | null;
}

/** Spreads photos and story lines over one shared sequence, in order. */
export function reliveFrames(item: MomentViewItem): ReliveFrame[] {
  const photos = item.media
    .filter(media => media.mediaType === 'photo')
    .map(media => media.url);
  const lines = storyLines(item.note);
  const count = Math.max(photos.length, lines.length, 1);
  const at = (list: string[], index: number) =>
    list[Math.floor((index * list.length) / count)] ?? null;
  return Array.from({ length: count }, (_, index) => ({
    photo: at(photos, index),
    line: at(lines, index),
  }));
}

/** Marks offered when making a custom occasion. */
export const EMOJI_CHOICES = [
  '💍',
  '💋',
  '🌹',
  '✈️',
  '🎂',
  '🎉',
  '📚',
  '☕',
  '🎬',
  '🌧️',
  '🏠',
  '😂',
  '🌙',
  '🎁',
  '💌',
  '⭐',
] as const;

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function readMoment(value: unknown): MomentViewItem | null {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    value.id.length === 0
  ) {
    return null;
  }
  const text = (field: unknown) =>
    typeof field === 'string' && field ? field : null;
  const occasionRef =
    typeof value.occasionRef === 'string' ? value.occasionRef : '';
  const media: MomentMedia[] = Array.isArray(value.media)
    ? value.media.flatMap(item =>
        isRecord(item) &&
        typeof item.url === 'string' &&
        (item.mediaType === 'photo' || item.mediaType === 'video')
          ? [{ mediaType: item.mediaType, url: item.url }]
          : [],
      )
    : (value.mediaType === 'photo' || value.mediaType === 'video') &&
      typeof value.mediaUrl === 'string'
    ? [{ mediaType: value.mediaType, url: value.mediaUrl }]
    : [];
  return {
    category: categoryFor(value.category, occasionRef),
    template:
      MOMENT_TEMPLATES.find(option => option === value.template) ?? 'polaroid',
    locationName: text(value.locationName),
    stickers: Array.isArray(value.stickers)
      ? value.stickers.filter(
          (item): item is string => typeof item === 'string',
        )
      : [],
    media,
    favorite: value.favorite === true,
    partnerFavorite: value.partnerFavorite === true,
    myReaction: text(value.myReaction),
    partnerReaction: text(value.partnerReaction),
    myComment: text(value.myComment),
    partnerComment: text(value.partnerComment),
    id: value.id,
    emoji: typeof value.emoji === 'string' && value.emoji ? value.emoji : '✨',
    title: typeof value.title === 'string' ? value.title : '',
    note: typeof value.note === 'string' ? value.note : null,
    occasionRef,
    occasionLabel:
      typeof value.occasionLabel === 'string' ? value.occasionLabel : '',
    occurredAt: typeof value.occurredAt === 'string' ? value.occurredAt : '',
    mediaType:
      value.mediaType === 'photo' || value.mediaType === 'video'
        ? value.mediaType
        : null,
    mediaUrl: typeof value.mediaUrl === 'string' ? value.mediaUrl : null,
    mine: value.mine === true,
    createdAt: typeof value.createdAt === 'string' ? value.createdAt : '',
  };
}

function readOccasion(value: unknown): CustomOccasionView | null {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    value.id.length === 0 ||
    typeof value.emoji !== 'string' ||
    !value.emoji ||
    typeof value.label !== 'string' ||
    !value.label
  ) {
    return null;
  }
  return {
    id: value.id,
    emoji: value.emoji,
    label: value.label,
    mine: value.mine === true,
  };
}

export function readMomentsView(value: unknown): MomentsView {
  if (!isRecord(value)) {
    fail('moments view');
  }
  const moments = Array.isArray(value.moments)
    ? value.moments
        .map(readMoment)
        .filter((moment): moment is MomentViewItem => moment !== null)
    : [];
  const occasions = Array.isArray(value.occasions)
    ? value.occasions
        .map(readOccasion)
        .filter((occasion): occasion is CustomOccasionView => occasion !== null)
    : [];
  return { moments, occasions };
}
