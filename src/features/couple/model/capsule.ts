import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';

export type CapsuleMediaType = 'letter' | 'photo' | 'video';

/**
 * One capsule as this phone may see it. A sealed partner capsule carries
 * neither body nor mediaUrl; the author previews anytime, and everyone can
 * read once the unlock moment passes.
 */
export interface CapsuleViewItem {
  id: string;
  title: string;
  mediaType: CapsuleMediaType;
  mine: boolean;
  unlockAt: string;
  unlocked: boolean;
  openedAt: string | null;
  createdAt: string;
  body: string | null;
  mediaUrl: string | null;
}

/** Viewer-relative capsule list, mirroring the backend view. */
export interface CapsulesView {
  capsules: CapsuleViewItem[];
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function readCapsule(value: unknown): CapsuleViewItem | null {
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
    mediaType:
      value.mediaType === 'photo' || value.mediaType === 'video'
        ? value.mediaType
        : 'letter',
    mine: value.mine === true,
    unlockAt: typeof value.unlockAt === 'string' ? value.unlockAt : '',
    unlocked: value.unlocked === true,
    openedAt: typeof value.openedAt === 'string' ? value.openedAt : null,
    createdAt: typeof value.createdAt === 'string' ? value.createdAt : '',
    body: typeof value.body === 'string' ? value.body : null,
    mediaUrl: typeof value.mediaUrl === 'string' ? value.mediaUrl : null,
  };
}

export function readCapsulesView(value: unknown): CapsulesView {
  if (!isRecord(value)) {
    fail('capsules view');
  }
  const capsules = Array.isArray(value.capsules)
    ? value.capsules
        .map(readCapsule)
        .filter((capsule): capsule is CapsuleViewItem => capsule !== null)
    : [];
  return { capsules };
}

/** Whole days until unlock from now (0 once the moment has passed). */
export function capsuleDaysRemaining(
  item: CapsuleViewItem,
  nowMs: number,
): number {
  const unlockMs = Date.parse(item.unlockAt);
  if (!Number.isFinite(unlockMs)) {
    return 0;
  }
  return Math.max(0, Math.ceil((unlockMs - nowMs) / 86_400_000));
}
