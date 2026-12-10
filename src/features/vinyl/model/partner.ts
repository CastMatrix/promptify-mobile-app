import type { PlaybackCommand, RecordSummary } from './types';

/**
 * A record names its creator and which way it travelled, which is enough to tell the
 * partner's updates from your own without knowing your user id.
 */
export function isPartner(
  record: RecordSummary,
  userId: string | null,
): boolean {
  if (!userId) {
    return false;
  }
  return record.direction === 'received'
    ? userId === record.from.id
    : userId !== record.from.id;
}

const PARTNER_ACTIONS: Record<PlaybackCommand['type'], string> = {
  play: 'dropped the needle',
  pause: 'paused the record',
  resume: 'started the record again',
  seek: 'moved the needle',
  track: 'changed the track',
  side: 'flipped the record',
  stop: 'lifted the needle',
};

export function partnerActionText(type: string): string | null {
  return type in PARTNER_ACTIONS
    ? `Your partner ${PARTNER_ACTIONS[type as PlaybackCommand['type']]}.`
    : null;
}
