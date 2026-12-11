import type { ChatMessage } from './types';

export const CHAT_EDIT_WINDOW_MS = 15 * 60_000;

export type TickState = 'deleted' | 'sent' | 'delivered' | 'read';

/** WhatsApp-style ticks for my own messages. */
export function tickState(
  message: ChatMessage,
  viewerId: string | null,
): TickState {
  if (message.deleted) {
    return 'deleted';
  }
  if (message.senderId !== viewerId) {
    return 'sent';
  }
  if (message.read) {
    return 'read';
  }
  return message.delivered ? 'delivered' : 'sent';
}

export function compareMessages(a: ChatMessage, b: ChatMessage): number {
  if (a.createdAt !== b.createdAt) {
    return a.createdAt < b.createdAt ? -1 : 1;
  }
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * Inserts or replaces a message in an ascending list, matching first by
 * server id, then by client id (which reconciles optimistic sends).
 */
export function upsertMessage(
  messages: readonly ChatMessage[],
  incoming: ChatMessage,
): ChatMessage[] {
  const byId = messages.findIndex(m => m.id === incoming.id);
  if (byId >= 0) {
    const next = [...messages];
    next[byId] = incoming;
    return next;
  }
  if (incoming.clientId) {
    const byClientId = messages.findIndex(
      m => m.clientId === incoming.clientId,
    );
    if (byClientId >= 0) {
      const next = [...messages];
      next[byClientId] = incoming;
      return next.sort(compareMessages);
    }
  }
  return [...messages, incoming].sort(compareMessages);
}

export function applyDeleted(
  messages: readonly ChatMessage[],
  messageId: string,
): ChatMessage[] {
  return messages.map(m =>
    m.id === messageId
      ? { ...m, deleted: true, body: '', pending: false, failed: false }
      : m,
  );
}

/** The newest message from the partner — the natural read-receipt target. */
export function latestPartnerMessageId(
  messages: readonly ChatMessage[],
  viewerId: string | null,
): string | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i]!;
    if (message.senderId !== viewerId && !message.deleted) {
      return message.id;
    }
  }
  return null;
}

export function messageCreatedAtOrNow(iso: string): Date {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function dayBefore(date: Date): Date {
  const previous = new Date(date);
  previous.setDate(previous.getDate() - 1);
  return previous;
}

export function dayLabel(iso: string, now: Date = new Date()): string {
  const date = messageCreatedAtOrNow(iso);
  if (sameDay(date, now)) {
    return 'Today';
  }
  if (sameDay(date, dayBefore(now))) {
    return 'Yesterday';
  }
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function clockTimeLabel(iso: string): string {
  return messageCreatedAtOrNow(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export type ChatRow =
  | { kind: 'day'; key: string; label: string }
  | { kind: 'message'; key: string; message: ChatMessage };

/** Ascending display rows with a day separator whenever the date changes. */
export function withDateSeparators(
  messages: readonly ChatMessage[],
  now: Date = new Date(),
): ChatRow[] {
  const rows: ChatRow[] = [];
  let currentLabel: string | null = null;
  for (const message of messages) {
    const label = dayLabel(message.createdAt, now);
    if (label !== currentLabel) {
      currentLabel = label;
      rows.push({
        kind: 'day',
        key: `day-${message.createdAt.slice(0, 10)}`,
        label,
      });
    }
    rows.push({ kind: 'message', key: message.id, message });
  }
  return rows;
}

export function canEditMessage(
  message: ChatMessage,
  viewerId: string | null,
  nowMs: number = Date.now(),
): boolean {
  if (
    message.deleted ||
    message.senderId !== viewerId ||
    message.pending ||
    message.failed
  ) {
    return false;
  }
  return (
    nowMs - messageCreatedAtOrNow(message.createdAt).getTime() <=
    CHAT_EDIT_WINDOW_MS
  );
}

export function makeClientId(nowMs: number = Date.now()): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${nowMs.toString(36)}-${random}`;
}
