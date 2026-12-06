import { ApiContractError } from '../errors/AppError';
import type { Pagination } from './apiTypes';

const DURATION_UNITS: Record<string, number> = {
  ms: 1,
  s: 1000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readSuccessData(payload: unknown): unknown {
  if (!isRecord(payload) || !('data' in payload)) {
    throw new ApiContractError(
      'The server response was not in the expected shape.',
    );
  }
  if (payload.success === false) {
    const message =
      typeof payload.message === 'string' ? payload.message.trim() : '';
    throw new ApiContractError(
      message.length > 0 && message.length <= 180
        ? message
        : 'The server rejected the request.',
    );
  }
  return payload.data;
}

export function readPagination(payload: unknown): Pagination | null {
  if (!isRecord(payload) || !isRecord(payload.meta)) {
    return null;
  }
  const pagination = payload.meta.pagination;
  if (!isRecord(pagination)) {
    return null;
  }
  const page = pagination.page;
  const limit = pagination.limit;
  const totalItems = pagination.totalItems;
  const totalPages = pagination.totalPages;
  if (
    typeof page !== 'number' ||
    typeof limit !== 'number' ||
    typeof totalItems !== 'number' ||
    typeof totalPages !== 'number'
  ) {
    return null;
  }
  return { page, limit, totalItems, totalPages };
}

/** Converts API durations such as "15m" into an absolute expiry timestamp. */
export function expiresInToTimestamp(
  expiresIn: string,
  now = Date.now(),
): number | undefined {
  const match = /^(\d+)(ms|s|m|h|d)$/.exec(expiresIn.trim());
  if (!match) {
    return undefined;
  }
  const amount = Number(match[1]);
  const unit = match[2];
  if (!unit || !Number.isFinite(amount)) {
    return undefined;
  }
  const multiplier = DURATION_UNITS[unit];
  if (multiplier === undefined) {
    return undefined;
  }
  return now + amount * multiplier;
}
