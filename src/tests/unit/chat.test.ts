import {
  applyDeleted,
  canEditMessage,
  clockTimeLabel,
  latestPartnerMessageId,
  tickState,
  upsertMessage,
  withDateSeparators,
} from '../../features/chat/model/chat';
import {
  readChatMessage,
  readChatSummary,
} from '../../features/chat/model/chatParse';
import type { ChatMessage } from '../../features/chat/model/types';

const ME = 'user-me';
const PARTNER = 'user-partner';

function message(overrides: Partial<ChatMessage>): ChatMessage {
  return {
    id: 'm-1',
    conversationId: 'conv-1',
    senderId: ME,
    clientId: null,
    body: 'hello',
    delivered: false,
    read: false,
    edited: false,
    deleted: false,
    createdAt: '2026-12-11T10:00:00.000Z',
    ...overrides,
  };
}

describe('upsertMessage', () => {
  it('inserts in chronological order', () => {
    const later = message({ id: 'm-2', createdAt: '2026-12-11T10:01:00.000Z' });
    const merged = upsertMessage([later], message({ id: 'm-1' }));
    expect(merged.map(m => m.id)).toEqual(['m-1', 'm-2']);
  });

  it('replaces by id, then by client id for optimistic sends', () => {
    const temp = message({ id: 'temp-c1', clientId: 'c1', pending: true });
    const confirmed = message({ id: 'srv-1', clientId: 'c1', delivered: true });
    const merged = upsertMessage([temp], confirmed);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ id: 'srv-1', delivered: true });

    const edited = message({
      id: 'srv-1',
      clientId: 'c1',
      body: 'edited',
      edited: true,
    });
    const again = upsertMessage(merged, edited);
    expect(again).toHaveLength(1);
    expect(again[0]!.body).toBe('edited');
  });
});

describe('tickState', () => {
  it('maps my messages sent → delivered → read', () => {
    expect(tickState(message({}), ME)).toBe('sent');
    expect(tickState(message({ delivered: true }), ME)).toBe('delivered');
    expect(tickState(message({ delivered: true, read: true }), ME)).toBe(
      'read',
    );
  });

  it('ignores ticks on partner and deleted messages', () => {
    expect(tickState(message({ senderId: PARTNER, read: true }), ME)).toBe(
      'sent',
    );
    expect(tickState(message({ deleted: true, read: true }), ME)).toBe(
      'deleted',
    );
  });
});

describe('latestPartnerMessageId and applyDeleted', () => {
  it('finds the newest partner message', () => {
    const messages = [
      message({
        id: 'm-1',
        senderId: PARTNER,
        createdAt: '2026-12-11T10:00:00.000Z',
      }),
      message({ id: 'm-2', createdAt: '2026-12-11T10:01:00.000Z' }),
      message({
        id: 'm-3',
        senderId: PARTNER,
        createdAt: '2026-12-11T10:02:00.000Z',
      }),
    ];
    expect(latestPartnerMessageId(messages, ME)).toBe('m-3');
    expect(latestPartnerMessageId([], ME)).toBeNull();
  });

  it('turns a message into a tombstone', () => {
    const result = applyDeleted([message({})], 'm-1');
    expect(result[0]).toMatchObject({ deleted: true, body: '' });
  });
});

describe('date separators and times', () => {
  const now = new Date(2026, 11, 11, 12, 0, 0);
  const at = (day: number, hour: number) =>
    new Date(2026, 11, day, hour, 0, 0).toISOString();

  it('labels today, yesterday, and older days', () => {
    const rows = withDateSeparators(
      [
        message({ id: 'a', createdAt: at(9, 9) }),
        message({ id: 'b', createdAt: at(10, 9) }),
        message({ id: 'c', createdAt: at(11, 9) }),
        message({ id: 'd', createdAt: at(11, 10) }),
      ],
      now,
    );
    const labels = rows
      .filter(r => r.kind === 'day')
      .map(r => (r as { label: string }).label);
    expect(labels).toHaveLength(3);
    expect(labels[1]).toBe('Yesterday');
    expect(labels[2]).toBe('Today');
    expect(labels[0]).toContain('2026');
  });

  it('formats clock times', () => {
    expect(clockTimeLabel(at(11, 9)).length).toBeGreaterThan(3);
  });
});

describe('canEditMessage', () => {
  it('allows own fresh messages only', () => {
    const fresh = message({ createdAt: '2026-12-11T12:00:00.000Z' });
    const nowMs = Date.parse('2026-12-11T12:05:00.000Z');
    expect(canEditMessage(fresh, ME, nowMs)).toBe(true);
    expect(canEditMessage(fresh, PARTNER, nowMs)).toBe(false);
    expect(canEditMessage(message({ deleted: true }), ME, nowMs)).toBe(false);
    expect(canEditMessage(fresh, ME, nowMs + 16 * 60_000)).toBe(false);
  });
});

describe('parsers', () => {
  it('reads a chat message and rejects junk', () => {
    expect(
      readChatMessage({
        id: 'm-1',
        conversationId: 'c',
        senderId: ME,
        clientId: null,
        body: 'hi',
        delivered: true,
        read: false,
        edited: false,
        deleted: false,
        createdAt: '2026-12-11T10:00:00.000Z',
      }),
    ).toMatchObject({ id: 'm-1', body: 'hi', delivered: true });
    expect(readChatMessage({ id: 42 })).toBeNull();
    expect(readChatMessage(null)).toBeNull();
  });

  it('reads a summary with a clamped unread count', () => {
    const summary = readChatSummary({
      conversationId: null,
      lastMessage: null,
      unreadCount: -3,
      partnerId: PARTNER,
      partnerName: 'Ben',
      partnerOnline: true,
    });
    expect(summary).toMatchObject({
      unreadCount: 0,
      partnerName: 'Ben',
      partnerOnline: true,
    });
    expect(readChatSummary({ unreadCount: 1 })).toBeNull();
  });
});
