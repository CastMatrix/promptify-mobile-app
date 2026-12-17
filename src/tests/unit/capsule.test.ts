import {
  capsuleDaysRemaining,
  readCapsulesView,
  type CapsuleViewItem,
} from '../../features/couple/model/capsule';

const NOW = Date.parse('2026-12-12T10:00:00Z');

function item(partial: Partial<CapsuleViewItem>): CapsuleViewItem {
  return {
    id: 'c1',
    title: 'For later',
    mediaType: 'letter',
    mine: true,
    unlockAt: new Date(NOW + 7 * 86_400_000).toISOString(),
    unlocked: false,
    openedAt: null,
    createdAt: new Date(NOW).toISOString(),
    body: 'Dear you…',
    mediaUrl: null,
    ...partial,
  };
}

describe('readCapsulesView', () => {
  it('reads a full payload, keeping sealed partner content null', () => {
    const view = readCapsulesView({
      capsules: [
        {
          id: 'a',
          title: 'For our anniversary',
          mediaType: 'letter',
          mine: false,
          unlockAt: '2027-01-01T00:00:00.000Z',
          unlocked: false,
          openedAt: null,
          createdAt: '2026-12-12T10:00:00.000Z',
          body: null,
          mediaUrl: null,
        },
        {
          id: 'b',
          title: 'Beach day',
          mediaType: 'photo',
          mine: true,
          unlockAt: '2026-12-01T00:00:00.000Z',
          unlocked: true,
          openedAt: '2026-12-05T09:30:00.000Z',
          createdAt: '2026-11-20T10:00:00.000Z',
          body: 'Our first trip',
          mediaUrl: 'signed://homes/x/beach.jpg',
        },
      ],
    });
    expect(view.capsules).toHaveLength(2);
    expect(view.capsules[0]).toMatchObject({
      id: 'a',
      mediaType: 'letter',
      mine: false,
      unlocked: false,
      body: null,
      mediaUrl: null,
    });
    expect(view.capsules[1]).toMatchObject({
      id: 'b',
      mediaType: 'photo',
      mine: true,
      unlocked: true,
      openedAt: '2026-12-05T09:30:00.000Z',
      body: 'Our first trip',
      mediaUrl: 'signed://homes/x/beach.jpg',
    });
  });

  it('throws on a non-record payload', () => {
    expect(() => readCapsulesView('nope')).toThrow();
    expect(() => readCapsulesView(null)).toThrow();
    expect(() => readCapsulesView([1, 2, 3])).toThrow();
  });

  it('drops malformed items and defaults the rest', () => {
    const view = readCapsulesView({
      capsules: [
        { title: 'missing id' },
        'not-a-record',
        null,
        {
          id: 'ok',
          mediaType: 'audio',
          unlocked: 'yes',
          body: 42,
          mediaUrl: 7,
        },
        {
          id: 'vid',
          title: 'Our first dance',
          mediaType: 'video',
          mine: false,
          unlockAt: '2026-12-01T00:00:00.000Z',
          unlocked: true,
          openedAt: null,
          createdAt: '2026-11-20T10:00:00.000Z',
          body: 'Watch this first',
          mediaUrl: 'signed://vinyl/x/capsule-video/clip.mp4',
        },
      ],
    });
    expect(view.capsules).toHaveLength(2);
    expect(view.capsules[0]).toMatchObject({
      id: 'ok',
      title: '',
      mediaType: 'letter',
      mine: false,
      unlocked: false,
      body: null,
      mediaUrl: null,
    });
    // A real video capsule keeps its kind (not the letter fallback).
    expect(view.capsules[1]).toMatchObject({
      id: 'vid',
      mediaType: 'video',
      unlocked: true,
      mediaUrl: 'signed://vinyl/x/capsule-video/clip.mp4',
    });
    expect(readCapsulesView({ capsules: 'nope' }).capsules).toEqual([]);
    expect(readCapsulesView({}).capsules).toEqual([]);
  });
});

describe('capsuleDaysRemaining', () => {
  it('counts whole days until unlock, clamped at zero', () => {
    expect(capsuleDaysRemaining(item({}), NOW)).toBe(7);
    expect(
      capsuleDaysRemaining(
        item({ unlockAt: new Date(NOW + 36 * 3_600_000).toISOString() }),
        NOW,
      ),
    ).toBe(2);
    expect(
      capsuleDaysRemaining(
        item({ unlockAt: new Date(NOW - 3_600_000).toISOString() }),
        NOW,
      ),
    ).toBe(0);
    expect(capsuleDaysRemaining(item({ unlockAt: 'not-a-date' }), NOW)).toBe(0);
  });
});
