import {
  readSplitSnapTimeline,
  readSplitSnapView,
  splitSnapWeekKey,
} from '../../features/couple/model/splitSnap';

describe('readSplitSnapView', () => {
  it('reads a revealed split and absolutizes photo urls', () => {
    const view = readSplitSnapView({
      phase: 'revealed',
      hasPartner: true,
      themeId: 'currentView',
      challengeDate: '2026-12-25',
      youSubmitted: true,
      partnerSubmitted: true,
      yourPhotoUrl: '/media/you.jpg',
      yourCamera: 'back',
      partnerPhotoUrl: 'https://cdn.test/partner.jpg',
      partnerCamera: 'front',
      startedByMe: true,
      roundsPlayed: 2,
      latestMemoryId: 'memory-1',
      latestFavorited: true,
      vaultCount: 1,
    });
    expect(view.phase).toBe('revealed');
    expect(view.yourPhotoUrl).toMatch(/you\.jpg$/);
    expect(view.partnerPhotoUrl).toBe('https://cdn.test/partner.jpg');
    expect(view.themeId).toBe('currentView');
    expect(view.latestFavorited).toBe(true);
  });

  it('falls back to idle for malformed fields', () => {
    const view = readSplitSnapView({
      phase: 'nope',
      themeId: 'unknown',
      yourPhotoUrl: 12,
    });
    expect(view.phase).toBe('idle');
    expect(view.themeId).toBe('smile');
    expect(view.yourPhotoUrl).toBeNull();
    expect(view.hasPartner).toBe(false);
  });

  it('rejects a non-record payload', () => {
    expect(() => readSplitSnapView('split')).toThrow();
  });
});

describe('split snap timeline', () => {
  it('reads memories and groups them by week', () => {
    const timeline = readSplitSnapTimeline({
      items: [
        {
          id: 'memory-1',
          themeId: 'smile',
          challengeDate: '2026-12-25',
          revealedAt: '2026-12-25T18:00:00.000Z',
          yourPhotoUrl: '/media/you.jpg',
          yourCamera: 'front',
          partnerPhotoUrl: '/media/partner.jpg',
          partnerCamera: 'back',
          favorited: false,
          anniversary: true,
        },
      ],
    });
    expect(timeline.items[0]?.anniversary).toBe(true);
    expect(splitSnapWeekKey('2026-12-25')).toBe('2026-12-21');
  });
});
