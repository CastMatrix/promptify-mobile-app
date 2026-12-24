import {
  readSplitSnapView,
  secondsUntil,
} from '../../features/couple/model/splitSnap';

describe('readSplitSnapView', () => {
  it('reads a revealed view and absolutizes photo urls', () => {
    const view = readSplitSnapView({
      phase: 'revealed',
      hasPartner: true,
      secondsLeft: 0,
      windowEndsAt: '2026-12-24T10:02:00.000Z',
      youSubmitted: true,
      partnerSubmitted: true,
      yourFrontUrl: '/media/front.jpg',
      yourBackUrl: 'https://cdn.test/back.jpg',
      partnerFrontUrl: '/media/p-front.jpg',
      partnerBackUrl: '/media/p-back.jpg',
      startedByMe: true,
      partnerMissed: false,
      roundsPlayed: 2,
    });
    expect(view.phase).toBe('revealed');
    expect(view.yourFrontUrl).toMatch(/front\.jpg$/);
    expect(view.yourBackUrl).toBe('https://cdn.test/back.jpg');
    expect(view.partnerFrontUrl).toMatch(/p-front\.jpg$/);
    expect(view.roundsPlayed).toBe(2);
  });

  it('falls back to idle for malformed fields', () => {
    const view = readSplitSnapView({
      phase: 'nope',
      secondsLeft: -3,
      yourFrontUrl: 12,
    });
    expect(view.phase).toBe('idle');
    expect(view.secondsLeft).toBe(0);
    expect(view.yourFrontUrl).toBeNull();
    expect(view.hasPartner).toBe(false);
  });

  it('rejects a non-record payload', () => {
    expect(() => readSplitSnapView('split')).toThrow();
  });
});

describe('secondsUntil', () => {
  it('counts down from the server deadline', () => {
    const ends = '2026-12-24T10:02:00.000Z';
    const now = Date.parse('2026-12-24T10:00:30.000Z');
    expect(secondsUntil(ends, now)).toBe(90);
    expect(secondsUntil(ends, Date.parse(ends))).toBe(0);
    expect(secondsUntil(null, now)).toBe(0);
  });
});
