import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';
import type { Point, Stroke } from './types';

export const CODRAW_CANVAS = 1000;

export interface CoDrawStrokeView extends Stroke {
  mine: boolean;
}

export interface CoDrawView {
  hasPartner: boolean;
  partnerPresent: boolean;
  revision: number;
  strokes: CoDrawStrokeView[];
}

export interface CoDrawLiveStroke {
  color: string;
  width: number;
  points: Point[];
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function readCount(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
    ? value
    : 0;
}

function readPoint(value: unknown): Point | null {
  if (!isRecord(value)) {
    return null;
  }
  if (typeof value.x !== 'number' || typeof value.y !== 'number') {
    return null;
  }
  return { x: value.x, y: value.y };
}

function readStroke(value: unknown): CoDrawStrokeView | null {
  if (!isRecord(value) || typeof value.id !== 'string') {
    return null;
  }
  if (typeof value.color !== 'string' || typeof value.width !== 'number') {
    return null;
  }
  if (!Array.isArray(value.points)) {
    return null;
  }
  const points = value.points
    .map(readPoint)
    .filter((point): point is Point => point !== null);
  if (points.length === 0) {
    return null;
  }
  return {
    id: value.id,
    color: value.color,
    width: value.width,
    points,
    mine: value.mine === true,
  };
}

export function readCoDrawView(value: unknown): CoDrawView {
  if (!isRecord(value)) {
    fail('co-draw view');
  }
  const strokes = Array.isArray(value.strokes)
    ? value.strokes
        .map(readStroke)
        .filter((stroke): stroke is CoDrawStrokeView => stroke !== null)
    : [];
  return {
    hasPartner: value.hasPartner === true,
    partnerPresent: value.partnerPresent === true,
    revision: readCount(value.revision),
    strokes,
  };
}

export function readCoDrawLive(value: unknown): CoDrawLiveStroke | null {
  if (!isRecord(value)) {
    return null;
  }
  if (typeof value.color !== 'string' || typeof value.width !== 'number') {
    return null;
  }
  if (!Array.isArray(value.points)) {
    return null;
  }
  const points = value.points
    .map(readPoint)
    .filter((point): point is Point => point !== null);
  if (points.length === 0) {
    return null;
  }
  return { color: value.color, width: value.width, points };
}

/** Map a canvas touch into the shared 0–1000 board. */
export function toBoardPoint(
  x: number,
  y: number,
  width: number,
  height: number,
): Point {
  const safeW = width > 0 ? width : 1;
  const safeH = height > 0 ? height : 1;
  return {
    x: Math.max(0, Math.min(CODRAW_CANVAS, (x / safeW) * CODRAW_CANVAS)),
    y: Math.max(0, Math.min(CODRAW_CANVAS, (y / safeH) * CODRAW_CANVAS)),
  };
}

/** Keep live payloads small enough for the socket. */
export function clipLivePoints(points: Point[], max = 80): Point[] {
  if (points.length <= max) {
    return points;
  }
  const stride = Math.ceil(points.length / max);
  const sampled = points.filter((_, index) => index % stride === 0);
  const last = points[points.length - 1];
  if (last && sampled[sampled.length - 1] !== last) {
    sampled.push(last);
  }
  return sampled.slice(0, max);
}
