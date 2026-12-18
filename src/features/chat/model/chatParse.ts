import { isRecord } from '../../../core/api/envelope';
import type {
  ChatHistoryPage,
  ChatMessage,
  ChatSummary,
  MarkReadResult,
  SendChatResult,
} from './types';

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export function readChatMessage(value: unknown): ChatMessage | null {
  if (!isRecord(value)) {
    return null;
  }
  const id = stringOrNull(value.id);
  const senderId = stringOrNull(value.senderId);
  const createdAt = stringOrNull(value.createdAt);
  if (!id || !senderId || !createdAt) {
    return null;
  }
  return {
    id,
    conversationId: stringOrNull(value.conversationId) ?? '',
    senderId,
    clientId: stringOrNull(value.clientId),
    body: typeof value.body === 'string' ? value.body : '',
    mediaUrl: stringOrNull(value.mediaUrl),
    mediaType:
      value.mediaType === 'photo' || value.mediaType === 'voice'
        ? value.mediaType
        : null,
    voiceDurationMs:
      typeof value.voiceDurationMs === 'number' &&
      Number.isFinite(value.voiceDurationMs)
        ? value.voiceDurationMs
        : null,
    delivered: value.delivered === true,
    read: value.read === true,
    edited: value.edited === true,
    deleted: value.deleted === true,
    createdAt,
  };
}

export function readChatSummary(value: unknown): ChatSummary | null {
  if (!isRecord(value)) {
    return null;
  }
  const partnerId = stringOrNull(value.partnerId);
  if (!partnerId) {
    return null;
  }
  return {
    conversationId: stringOrNull(value.conversationId),
    lastMessage:
      value.lastMessage === null || value.lastMessage === undefined
        ? null
        : readChatMessage(value.lastMessage),
    unreadCount:
      typeof value.unreadCount === 'number' &&
      Number.isFinite(value.unreadCount)
        ? Math.max(0, Math.trunc(value.unreadCount))
        : 0,
    partnerId,
    partnerName: stringOrNull(value.partnerName),
    partnerOnline: value.partnerOnline === true,
  };
}

export function readChatHistoryPage(value: unknown): ChatHistoryPage | null {
  if (!isRecord(value) || !Array.isArray(value.messages)) {
    return null;
  }
  const messages = value.messages
    .map(readChatMessage)
    .filter((message): message is ChatMessage => message !== null);
  return {
    messages,
    nextCursor: stringOrNull(value.nextCursor),
    unreadCount:
      typeof value.unreadCount === 'number' &&
      Number.isFinite(value.unreadCount)
        ? Math.max(0, Math.trunc(value.unreadCount))
        : 0,
  };
}

export function readSendChatResult(value: unknown): SendChatResult | null {
  if (!isRecord(value)) {
    return null;
  }
  const message = readChatMessage(value.message);
  if (!message) {
    return null;
  }
  return {
    message,
    delivered: value.delivered === true,
    duplicate: value.duplicate === true,
  };
}

export function readMarkReadResult(value: unknown): MarkReadResult | null {
  if (!isRecord(value)) {
    return null;
  }
  return {
    unreadCount:
      typeof value.unreadCount === 'number' &&
      Number.isFinite(value.unreadCount)
        ? Math.max(0, Math.trunc(value.unreadCount))
        : 0,
    marked:
      typeof value.marked === 'number' && Number.isFinite(value.marked)
        ? Math.max(0, Math.trunc(value.marked))
        : 0,
  };
}
