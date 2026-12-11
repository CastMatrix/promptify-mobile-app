import i18n from '../../../localization/i18n';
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

const PARTNER_ACTION_TYPES: ReadonlySet<string> = new Set([
  'play',
  'pause',
  'resume',
  'seek',
  'track',
  'side',
  'stop',
]);

export type PartnerActionType = PlaybackCommand['type'];

export function partnerActionText(type: string): string | null {
  if (!PARTNER_ACTION_TYPES.has(type)) {
    return null;
  }
  return i18n.t('vinyl.partnerDid', {
    action: i18n.t(`vinyl.partnerAction.${type}`),
  });
}
