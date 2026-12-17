import { isRecord } from '../../../core/api/envelope';

/** Inbound socket events from the walkie gateway. */
export const WALKIE_JOIN_EVENT = 'walkie:join';
export const WALKIE_LEAVE_EVENT = 'walkie:leave';
export const WALKIE_SIGNAL_EVENT = 'walkie:signal';
export const WALKIE_PRESENCE_EVENT = 'walkie:presence';

/** Free public STUN so calls connect from most home/carrier networks without a TURN server. */
export const WALKIE_ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }];

/** One ICE candidate as relayed between the phones; null means end-of-candidates. */
export interface WalkieIceCandidateInit {
  candidate: string;
  sdpMid?: string | null;
  sdpMLineIndex?: number | null;
  usernameFragment?: string;
}

/** A single WebRTC negotiation message plus the server-injected sender id. */
export type WalkieSignalMessage =
  | { type: 'offer'; sdp: string }
  | { type: 'answer'; sdp: string }
  | { type: 'candidate'; candidate: WalkieIceCandidateInit | null };

export type WalkieSignalPayload = WalkieSignalMessage & { fromUserId: string };

/** Partner entered or left the walkie screen. */
export interface WalkiePresence {
  userId: string;
  present: boolean;
}

function readIceCandidate(value: unknown): WalkieIceCandidateInit | null {
  if (
    !isRecord(value) ||
    typeof value.candidate !== 'string' ||
    !value.candidate
  ) {
    return null;
  }
  return {
    candidate: value.candidate,
    sdpMid:
      typeof value.sdpMid === 'string' || value.sdpMid === null
        ? value.sdpMid
        : undefined,
    sdpMLineIndex:
      typeof value.sdpMLineIndex === 'number' || value.sdpMLineIndex === null
        ? value.sdpMLineIndex
        : undefined,
    usernameFragment:
      typeof value.usernameFragment === 'string'
        ? value.usernameFragment
        : undefined,
  };
}

/** Tolerant parser: malformed signaling payloads are dropped (null). */
export function readWalkieSignal(value: unknown): WalkieSignalPayload | null {
  if (
    !isRecord(value) ||
    typeof value.fromUserId !== 'string' ||
    !value.fromUserId
  ) {
    return null;
  }
  const fromUserId = value.fromUserId;
  if (value.type === 'offer' || value.type === 'answer') {
    return typeof value.sdp === 'string' && value.sdp.length > 0
      ? { type: value.type, sdp: value.sdp, fromUserId }
      : null;
  }
  if (value.type === 'candidate') {
    if (value.candidate === null) {
      return { type: 'candidate', candidate: null, fromUserId };
    }
    const candidate = readIceCandidate(value.candidate);
    return candidate ? { type: 'candidate', candidate, fromUserId } : null;
  }
  return null;
}

/** Tolerant parser: malformed presence payloads are dropped (null). */
export function readWalkiePresence(value: unknown): WalkiePresence | null {
  if (
    !isRecord(value) ||
    typeof value.userId !== 'string' ||
    !value.userId ||
    typeof value.present !== 'boolean'
  ) {
    return null;
  }
  return { userId: value.userId, present: value.present };
}

function base64UrlDecode(segment: string): string {
  const padded = segment
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(segment.length / 4) * 4, '=');
  const decode = (globalThis as { atob?: (value: string) => string }).atob;
  if (!decode) {
    throw new Error('Base64 decoding is unavailable');
  }
  return decode(padded);
}

/**
 * The signed-in user's id from the access token subject (JWT `sub`),
 * decoded without verification — only used to pick the polite peer when
 * both phones happen to offer at the same moment.
 */
export function subjectFromAccessToken(token: string | null): string | null {
  if (!token) {
    return null;
  }
  try {
    const segment = token.split('.')[1];
    if (!segment) {
      return null;
    }
    const payload: unknown = JSON.parse(base64UrlDecode(segment));
    if (!isRecord(payload)) {
      return null;
    }
    return typeof payload.sub === 'string' && payload.sub.length > 0
      ? payload.sub
      : null;
  } catch {
    return null;
  }
}
