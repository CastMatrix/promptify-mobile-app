import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';
import type { DistanceView } from './types';

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function finiteOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function textOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/** Accepts both the REST view and the socket ack, which carries the same fields plus send metadata. */
export function readDistanceView(value: unknown): DistanceView {
  if (!isRecord(value)) {
    fail('location view');
  }
  return {
    sharing: value.sharing === true,
    partnerSharing: value.partnerSharing === true,
    distanceKm: finiteOrNull(value.distanceKm),
    partnerCity: textOrNull(value.partnerCity),
    lastUpdatedAt: textOrNull(value.lastUpdatedAt),
    isPartnerOnline: value.isPartnerOnline === true,
    serverTime: finiteOrNull(value.serverTime) ?? 0,
  };
}
