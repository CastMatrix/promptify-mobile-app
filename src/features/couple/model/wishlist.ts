import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';

export const WISH_CATEGORIES = [
  'places',
  'experiences',
  'things',
  'future',
] as const;
export const WISH_OWNERSHIPS = ['me', 'partner', 'both'] as const;
export const WISH_VISIBILITIES = ['private', 'shared', 'secret'] as const;
export const WISH_PRIORITIES = ['someday', 'soon', 'must'] as const;
export const WISH_STATUSES = [
  'dreamed',
  'planning',
  'in_progress',
  'completed',
] as const;
export const WISH_REACTIONS = [
  'love',
  'emotional',
  'excited',
  'want',
  'dreamy',
] as const;
export const SURPRISE_STATUSES = ['planning', 'purchased', 'ready'] as const;

export type WishCategory = (typeof WISH_CATEGORIES)[number];
export type WishOwnership = (typeof WISH_OWNERSHIPS)[number];
export type WishVisibility = (typeof WISH_VISIBILITIES)[number];
export type WishPriority = (typeof WISH_PRIORITIES)[number];
export type WishStatus = (typeof WISH_STATUSES)[number];
export type WishReaction = (typeof WISH_REACTIONS)[number];
export type SurpriseStatus = (typeof SURPRISE_STATUSES)[number];
export type WishFilter =
  | 'all'
  | 'mine'
  | 'partner'
  | 'shared'
  | 'mutual'
  | 'completed';
export type WishSort = 'recent' | 'oldest' | 'priority' | 'target';

export interface WishReactionView {
  reaction: WishReaction;
  mine: boolean;
  partner: boolean;
}

export interface WishView {
  id: string;
  title: string;
  description: string | null;
  category: WishCategory;
  ownership: WishOwnership;
  visibility: WishVisibility;
  priority: WishPriority;
  status: WishStatus;
  targetDate: string | null;
  estimatedBudget: number | null;
  currency: string | null;
  location: string | null;
  personalNote: string | null;
  coverUrl: string | null;
  mediaUrls: string[];
  mine: boolean;
  addedBy: 'me' | 'partner' | 'both';
  mutual: boolean;
  matchId: string | null;
  reactions: WishReactionView[];
  commentCount: number;
  canEdit: boolean;
  canDelete: boolean;
  surprise: { status: SurpriseStatus } | null;
  memoryId: string | null;
  plannedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WishCommentView {
  id: string;
  body: string;
  mine: boolean;
  createdAt: string;
}

export interface WishHistoryView {
  previousStatus: WishStatus | null;
  newStatus: WishStatus;
  mine: boolean;
  createdAt: string;
}

export interface WishDetailView extends WishView {
  comments: WishCommentView[];
  history: WishHistoryView[];
}

export interface WishlistStatistics {
  total: number;
  completed: number;
  pending: number;
  percent: number;
  categories: Record<WishCategory, { total: number; completed: number }>;
}

export interface WishMatchView {
  id: string;
  firstWishId: string;
  secondWishId: string;
  similarity: number;
  status: 'pending' | 'confirmed' | 'dismissed';
}

export interface WishlistView {
  wishes: WishView[];
  statistics: WishlistStatistics;
  matches: WishMatchView[];
}

export interface WishWriteInput {
  title: string;
  description?: string;
  category: WishCategory;
  ownership?: WishOwnership;
  visibility?: WishVisibility;
  priority?: WishPriority;
  targetDate?: string | null;
  estimatedBudget?: number | null;
  currency?: string | null;
  location?: string;
  personalNote?: string;
  coverKey?: string;
  mediaKeys?: string[];
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function oneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === 'string' &&
    (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function readReaction(value: unknown): WishReactionView | null {
  if (!isRecord(value)) {
    return null;
  }
  return {
    reaction: oneOf(value.reaction, WISH_REACTIONS, 'love'),
    mine: value.mine === true,
    partner: value.partner === true,
  };
}

export function readWishView(value: unknown): WishView | null {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    value.id.length === 0
  ) {
    return null;
  }
  return {
    id: value.id,
    title: typeof value.title === 'string' ? value.title : '',
    description:
      typeof value.description === 'string' ? value.description : null,
    category: oneOf(value.category, WISH_CATEGORIES, 'future'),
    ownership: oneOf(value.ownership, WISH_OWNERSHIPS, 'both'),
    visibility: oneOf(value.visibility, WISH_VISIBILITIES, 'shared'),
    priority: oneOf(value.priority, WISH_PRIORITIES, 'someday'),
    status: oneOf(value.status, WISH_STATUSES, 'dreamed'),
    targetDate: typeof value.targetDate === 'string' ? value.targetDate : null,
    estimatedBudget:
      typeof value.estimatedBudget === 'number' ? value.estimatedBudget : null,
    currency: typeof value.currency === 'string' ? value.currency : null,
    location: typeof value.location === 'string' ? value.location : null,
    personalNote:
      typeof value.personalNote === 'string' ? value.personalNote : null,
    coverUrl: typeof value.coverUrl === 'string' ? value.coverUrl : null,
    mediaUrls: Array.isArray(value.mediaUrls)
      ? value.mediaUrls.filter((url): url is string => typeof url === 'string')
      : [],
    mine: value.mine === true,
    addedBy:
      value.addedBy === 'partner' || value.addedBy === 'both'
        ? value.addedBy
        : 'me',
    mutual: value.mutual === true,
    matchId: typeof value.matchId === 'string' ? value.matchId : null,
    reactions: Array.isArray(value.reactions)
      ? value.reactions
          .map(readReaction)
          .filter((item): item is WishReactionView => item !== null)
      : [],
    commentCount:
      typeof value.commentCount === 'number' ? value.commentCount : 0,
    canEdit: value.canEdit === true,
    canDelete: value.canDelete === true,
    surprise:
      isRecord(value.surprise) &&
      typeof value.surprise.status === 'string' &&
      (SURPRISE_STATUSES as readonly string[]).includes(value.surprise.status)
        ? { status: value.surprise.status as SurpriseStatus }
        : null,
    memoryId: typeof value.memoryId === 'string' ? value.memoryId : null,
    plannedAt: typeof value.plannedAt === 'string' ? value.plannedAt : null,
    completedAt:
      typeof value.completedAt === 'string' ? value.completedAt : null,
    createdAt: typeof value.createdAt === 'string' ? value.createdAt : '',
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : '',
  };
}

function emptyStats(): WishlistStatistics {
  return {
    total: 0,
    completed: 0,
    pending: 0,
    percent: 0,
    categories: {
      places: { total: 0, completed: 0 },
      experiences: { total: 0, completed: 0 },
      things: { total: 0, completed: 0 },
      future: { total: 0, completed: 0 },
    },
  };
}

export function readWishlistView(value: unknown): WishlistView {
  if (!isRecord(value)) {
    fail('wishlist view');
  }
  const wishes = Array.isArray(value.wishes)
    ? value.wishes
        .map(readWishView)
        .filter((wish): wish is WishView => wish !== null)
    : [];
  const stats = isRecord(value.statistics) ? value.statistics : {};
  const categories = isRecord(stats.categories) ? stats.categories : {};
  const readCat = (key: WishCategory) => {
    const entry = isRecord(categories[key]) ? categories[key] : {};
    return {
      total: typeof entry.total === 'number' ? entry.total : 0,
      completed: typeof entry.completed === 'number' ? entry.completed : 0,
    };
  };
  const matches = Array.isArray(value.matches)
    ? value.matches.flatMap(item => {
        if (!isRecord(item) || typeof item.id !== 'string') {
          return [];
        }
        return [
          {
            id: item.id,
            firstWishId:
              typeof item.firstWishId === 'string' ? item.firstWishId : '',
            secondWishId:
              typeof item.secondWishId === 'string' ? item.secondWishId : '',
            similarity:
              typeof item.similarity === 'number' ? item.similarity : 0,
            status:
              item.status === 'confirmed' || item.status === 'dismissed'
                ? item.status
                : 'pending',
          } satisfies WishMatchView,
        ];
      })
    : [];
  return {
    wishes,
    statistics: {
      total: typeof stats.total === 'number' ? stats.total : wishes.length,
      completed: typeof stats.completed === 'number' ? stats.completed : 0,
      pending: typeof stats.pending === 'number' ? stats.pending : 0,
      percent: typeof stats.percent === 'number' ? stats.percent : 0,
      categories: {
        places: readCat('places'),
        experiences: readCat('experiences'),
        things: readCat('things'),
        future: readCat('future'),
      },
    },
    matches,
  };
}

export function readWishDetail(value: unknown): WishDetailView {
  const wish = readWishView(value);
  if (!wish || !isRecord(value)) {
    fail('wish detail');
  }
  const comments = Array.isArray(value.comments)
    ? value.comments.flatMap(item => {
        if (!isRecord(item) || typeof item.id !== 'string') {
          return [];
        }
        return [
          {
            id: item.id,
            body: typeof item.body === 'string' ? item.body : '',
            mine: item.mine === true,
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
          },
        ];
      })
    : [];
  const history = Array.isArray(value.history)
    ? value.history.flatMap(item => {
        if (!isRecord(item)) {
          return [];
        }
        return [
          {
            previousStatus:
              typeof item.previousStatus === 'string'
                ? oneOf(item.previousStatus, WISH_STATUSES, 'dreamed')
                : null,
            newStatus: oneOf(item.newStatus, WISH_STATUSES, 'dreamed'),
            mine: item.mine === true,
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
          },
        ];
      })
    : [];
  return { ...wish, comments, history };
}

export function readRandomWish(value: unknown): WishView | null {
  if (!isRecord(value)) {
    fail('random wish');
  }
  if (value.wish === null || value.wish === undefined) {
    return null;
  }
  return readWishView(value.wish);
}

const PRIORITY_RANK: Record<WishPriority, number> = {
  must: 0,
  soon: 1,
  someday: 2,
};

export function filterWishes(
  wishes: WishView[],
  filter: WishFilter,
): WishView[] {
  switch (filter) {
    case 'mine':
      return wishes.filter(wish => wish.mine);
    case 'partner':
      return wishes.filter(wish => !wish.mine);
    case 'shared':
      return wishes.filter(wish => wish.visibility === 'shared');
    case 'mutual':
      return wishes.filter(wish => wish.mutual);
    case 'completed':
      return wishes.filter(wish => wish.status === 'completed');
    default:
      return wishes;
  }
}

export function sortWishes(wishes: WishView[], sort: WishSort): WishView[] {
  const copy = [...wishes];
  copy.sort((a, b) => {
    if (sort === 'oldest') {
      return a.createdAt.localeCompare(b.createdAt);
    }
    if (sort === 'priority') {
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    }
    if (sort === 'target') {
      if (!a.targetDate && !b.targetDate) {
        return 0;
      }
      if (!a.targetDate) {
        return 1;
      }
      if (!b.targetDate) {
        return -1;
      }
      return a.targetDate.localeCompare(b.targetDate);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
  return copy;
}

/** Whole local days until a YYYY-MM-DD target. Negative once the day has passed. */
export function wishDaysUntil(targetDate: string, now: Date): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(targetDate);
  if (!match) {
    return null;
  }
  const target = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function emptyWishlist(): WishlistView {
  return { wishes: [], statistics: emptyStats(), matches: [] };
}
