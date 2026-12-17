import { readWatchPartyView } from '../../features/couple/model/watchParty';

describe('readWatchPartyView', () => {
  it('parses a full counting view', () => {
    const view = readWatchPartyView({
      platform: 'YouTube',
      title: 'Dune: Part Two',
      phase: 'counting',
      startsAt: '2026-12-17T10:00:03.000Z',
      countdownMs: 3000,
      youReady: true,
      partnerReady: false,
    });
    expect(view).toEqual({
      platform: 'YouTube',
      title: 'Dune: Part Two',
      phase: 'counting',
      startsAt: '2026-12-17T10:00:03.000Z',
      countdownMs: 3000,
      youReady: true,
      partnerReady: false,
    });
  });

  it('preserves the playing phase', () => {
    const view = readWatchPartyView({
      platform: 'Prime',
      title: '',
      phase: 'playing',
      startsAt: '2026-12-17T10:00:03.000Z',
      countdownMs: 3000,
      youReady: true,
      partnerReady: true,
    });
    expect(view.phase).toBe('playing');
    expect(view.youReady).toBe(true);
    expect(view.partnerReady).toBe(true);
  });

  it('falls back to the idle Netflix session for malformed fields', () => {
    const view = readWatchPartyView({
      platform: 'Disney+',
      title: 42,
      phase: 'bogus',
      startsAt: 'not-a-date',
      countdownMs: '3000',
      youReady: 'true',
      partnerReady: 1,
    });
    expect(view).toEqual({
      platform: 'Netflix',
      title: '',
      phase: 'idle',
      startsAt: null,
      countdownMs: 3000,
      youReady: false,
      partnerReady: false,
    });
  });

  it('parses an empty object to the idle default view', () => {
    const view = readWatchPartyView({});
    expect(view.phase).toBe('idle');
    expect(view.platform).toBe('Netflix');
    expect(view.startsAt).toBeNull();
  });

  it('throws for non-record payloads', () => {
    expect(() => readWatchPartyView(null)).toThrow();
    expect(() => readWatchPartyView('watch-party')).toThrow();
    expect(() => readWatchPartyView(42)).toThrow();
    expect(() => readWatchPartyView(undefined)).toThrow();
  });
});
