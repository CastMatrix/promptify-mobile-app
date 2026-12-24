import { readTelepathyView } from '../../features/couple/model/telepathy';

describe('readTelepathyView', () => {
  it('reads the lobby view with safe defaults', () => {
    expect(readTelepathyView({ phase: 'idle', hasPartner: true })).toEqual({
      phase: 'idle',
      hasPartner: true,
      prompt: null,
      yourEntry: null,
      partnerEntry: null,
      partnerAnswered: false,
      youAnswered: false,
      youNext: false,
      partnerNext: false,
      matched: null,
      roundsPlayed: 0,
      matches: 0,
      currentStreak: 0,
      bestStreak: 0,
    });
  });

  it('reads an answering view with the shared prompt', () => {
    const view = readTelepathyView({
      phase: 'answering',
      hasPartner: true,
      prompt: {
        text: 'First fruit that pops into your head',
        category: 'First Thought',
      },
      yourEntry: 'Mango',
      partnerEntry: null,
      partnerAnswered: false,
      youAnswered: true,
      youNext: false,
      partnerNext: false,
      matched: null,
      roundsPlayed: 4,
      matches: 2,
      currentStreak: 1,
      bestStreak: 3,
    });
    expect(view.prompt?.text).toBe('First fruit that pops into your head');
    expect(view.yourEntry).toBe('Mango');
    expect(view.partnerEntry).toBeNull();
    expect(view.matched).toBeNull();
    expect(view.matches).toBe(2);
  });

  it('reads reveal verdicts both ways', () => {
    const matched = readTelepathyView({
      phase: 'revealed',
      hasPartner: true,
      prompt: { text: 'Name a midnight craving', category: 'Food & Mood' },
      yourEntry: 'pizza',
      partnerEntry: 'Pizza',
      partnerAnswered: true,
      youAnswered: true,
      youNext: true,
      partnerNext: false,
      matched: true,
      roundsPlayed: 5,
      matches: 3,
      currentStreak: 2,
      bestStreak: 3,
    });
    expect(matched.matched).toBe(true);
    expect(matched.partnerEntry).toBe('Pizza');

    const missed = readTelepathyView({
      phase: 'revealed',
      hasPartner: true,
      prompt: null,
      yourEntry: 'sunshine',
      partnerEntry: 'moonlight',
      matched: false,
      roundsPlayed: 6,
      matches: 3,
      currentStreak: 0,
      bestStreak: 3,
    });
    expect(missed.matched).toBe(false);
    expect(missed.currentStreak).toBe(0);
  });

  it('tolerates junk fields but rejects non-objects', () => {
    const view = readTelepathyView({
      phase: 'banana',
      hasPartner: 'yes',
      prompt: 'nope',
      yourEntry: 42,
      matched: 'maybe',
      roundsPlayed: -2,
      matches: 1.5,
    });
    expect(view.phase).toBe('idle');
    expect(view.hasPartner).toBe(false);
    expect(view.prompt).toBeNull();
    expect(view.yourEntry).toBeNull();
    expect(view.matched).toBeNull();
    expect(view.roundsPlayed).toBe(0);
    expect(view.matches).toBe(0);
    expect(() => readTelepathyView(null)).toThrow();
    expect(() => readTelepathyView('telepathy')).toThrow();
  });
});
