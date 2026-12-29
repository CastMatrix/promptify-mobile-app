import { formatDayLabel } from '../../../localization/formatting';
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
      ? {
          ...m,
          deleted: true,
          body: '',
          mediaUrl: null,
          mediaType: null,
          voiceDurationMs: null,
          pending: false,
          failed: false,
        }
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
    const label = formatDayLabel(message.createdAt, now);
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

export function messageCreatedAtOrNow(iso: string): Date {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export function canEditMessage(
  message: ChatMessage,
  viewerId: string | null,
  nowMs: number = Date.now(),
): boolean {
  if (
    message.deleted ||
    message.mediaType ||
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

const GROUP_GAP_MS = 5 * 60_000;

export interface GroupedMessageRow {
  kind: 'message';
  key: string;
  message: ChatMessage;
  startsGroup: boolean;
  endsGroup: boolean;
  /** Time and ticks show once per group, or where the ticks change. */
  showMeta: boolean;
}

export type GroupedChatRow =
  | Extract<ChatRow, { kind: 'day' }>
  | GroupedMessageRow;

function sameGroup(a: ChatRow | undefined, b: ChatRow | undefined): boolean {
  return (
    a?.kind === 'message' &&
    b?.kind === 'message' &&
    a.message.senderId === b.message.senderId &&
    messageCreatedAtOrNow(b.message.createdAt).getTime() -
      messageCreatedAtOrNow(a.message.createdAt).getTime() <=
      GROUP_GAP_MS
  );
}

/** Marks runs of quick messages from one person so they read as one thought. */
export function groupRows(
  rows: readonly ChatRow[],
  viewerId: string | null,
): GroupedChatRow[] {
  return rows.map((row, index) => {
    if (row.kind === 'day') {
      return row;
    }
    const next = rows[index + 1];
    const endsGroup = !sameGroup(row, next);
    return {
      ...row,
      startsGroup: !sameGroup(rows[index - 1], row),
      endsGroup,
      showMeta:
        endsGroup ||
        row.message.edited ||
        (next?.kind === 'message' &&
          tickState(row.message, viewerId) !==
            tickState(next.message, viewerId)),
    };
  });
}

function isEmojiJoiner(code: number): boolean {
  return (
    code === 0x200d ||
    code === 0xfe0f ||
    code === 0x20e3 ||
    (code >= 0x1f3fb && code <= 0x1f3ff) ||
    (code >= 0xe0020 && code <= 0xe007f)
  );
}

function isEmojiBase(code: number): boolean {
  return (
    (code >= 0x1f000 && code <= 0x1faff) ||
    (code >= 0x2600 && code <= 0x27bf) ||
    (code >= 0x2b00 && code <= 0x2bff) ||
    (code >= 0x2300 && code <= 0x23ff)
  );
}

/** One to three emoji and nothing else: shown large, without a bubble. */
export function isBigEmoji(body: string): boolean {
  const codes = Array.from(body.replace(/\s/g, ''), char =>
    char.codePointAt(0),
  );
  let count = 0;
  let joined = false;
  for (const code of codes) {
    if (code === undefined) {
      return false;
    }
    if (isEmojiJoiner(code)) {
      joined = code === 0x200d;
      continue;
    }
    if (!isEmojiBase(code)) {
      return false;
    }
    if (!joined) {
      count += 1;
    }
    joined = false;
  }
  return count >= 1 && count <= 3;
}
