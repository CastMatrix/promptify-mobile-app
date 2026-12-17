import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';

export type MomentMediaType = 'photo' | 'video';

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

/** Built-in occasion marks everyone starts with. */
export interface PresetOccasion {
  key: string;
  emoji: string;
  labelKey: string;
}

export const PRESET_OCCASIONS: PresetOccasion[] = [
  {
    key: 'anniversary',
    emoji: '💍',
    labelKey: 'specialMoment.occasions.anniversary',
  },
  { key: 'trip', emoji: '✈️', labelKey: 'specialMoment.occasions.trip' },
  { key: 'first', emoji: '💋', labelKey: 'specialMoment.occasions.first' },
  { key: 'laugh', emoji: '😂', labelKey: 'specialMoment.occasions.laugh' },
  { key: 'rain', emoji: '🌧️', labelKey: 'specialMoment.occasions.rain' },
  { key: 'home', emoji: '🏠', labelKey: 'specialMoment.occasions.home' },
  {
    key: 'birthday',
    emoji: '🎂',
    labelKey: 'specialMoment.occasions.birthday',
  },
  { key: 'night', emoji: '🌙', labelKey: 'specialMoment.occasions.night' },
];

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
  return {
    id: value.id,
    emoji: typeof value.emoji === 'string' && value.emoji ? value.emoji : '✨',
    title: typeof value.title === 'string' ? value.title : '',
    note: typeof value.note === 'string' ? value.note : null,
    occasionRef: typeof value.occasionRef === 'string' ? value.occasionRef : '',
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
