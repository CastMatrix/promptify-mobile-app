import { readTriviaView } from '../../features/couple/model/trivia';

describe('readTriviaView', () => {
  it('parses a revealed round view', () => {
    const view = readTriviaView({
      phase: 'revealed',
      hasPartner: true,
      currentIndex: 1,
      totalQuestions: 5,
      question: {
        prompt: 'Capital of Australia?',
        category: 'Geography',
        options: ['Sydney', 'Canberra', 'Melbourne', 'Perth'],
      },
      correctIndex: 1,
      yourAnswer: 1,
      partnerAnswer: 0,
      partnerAnswered: true,
      youAnswered: true,
      youNext: false,
      partnerNext: true,
      yourScore: 2,
      partnerScore: 1,
      yourTotalScore: 9,
      partnerTotalScore: 7,
      roundsPlayed: 3,
    });
    expect(view.phase).toBe('revealed');
    expect(view.question).toEqual({
      prompt: 'Capital of Australia?',
      category: 'Geography',
      options: ['Sydney', 'Canberra', 'Melbourne', 'Perth'],
      kind: 'shared',
      role: 'shared',
    });
    expect(view.correctIndex).toBe(1);
    expect(view.yourAnswer).toBe(1);
    expect(view.partnerAnswer).toBe(0);
    expect(view.partnerNext).toBe(true);
    expect(view.yourTotalScore).toBe(9);
    expect(view.roundsPlayed).toBe(3);
  });

  it('parses an idle lobby view with no question', () => {
    const view = readTriviaView({
      phase: 'idle',
      hasPartner: false,
      currentIndex: 0,
      totalQuestions: 0,
      question: null,
      correctIndex: null,
      yourAnswer: null,
      partnerAnswer: null,
      partnerAnswered: false,
      youAnswered: false,
      youNext: false,
      partnerNext: false,
      yourScore: 0,
      partnerScore: 0,
      yourTotalScore: 4,
      partnerTotalScore: 0,
      roundsPlayed: 1,
    });
    expect(view.phase).toBe('idle');
    expect(view.hasPartner).toBe(false);
    expect(view.question).toBeNull();
    expect(view.yourTotalScore).toBe(4);
  });

  it('falls back to the empty lobby for malformed fields', () => {
    const view = readTriviaView({
      phase: 'bogus',
      hasPartner: 'true',
      currentIndex: -2,
      totalQuestions: 2.5,
      question: { prompt: 42, options: ['A', 7, 'B'] },
      correctIndex: '1',
      yourAnswer: -1,
      partnerAnswer: 1.5,
      partnerAnswered: 1,
      youAnswered: 'yes',
      yourScore: '3',
      roundsPlayed: -1,
    });
    expect(view.phase).toBe('idle');
    expect(view.hasPartner).toBe(false);
    expect(view.currentIndex).toBe(0);
    expect(view.totalQuestions).toBe(0);
    expect(view.question).toEqual({
      prompt: '',
      category: '',
      options: ['A', 'B'],
      kind: 'shared',
      role: 'shared',
    });
    expect(view.correctIndex).toBeNull();
    expect(view.yourAnswer).toBeNull();
    expect(view.partnerAnswer).toBeNull();
    expect(view.partnerAnswered).toBe(false);
    expect(view.yourScore).toBe(0);
    expect(view.roundsPlayed).toBe(0);
  });

  it('parses an empty object to the idle default view', () => {
    const view = readTriviaView({});
    expect(view.phase).toBe('idle');
    expect(view.question).toBeNull();
    expect(view.roundsPlayed).toBe(0);
    expect(view.customQuestions).toEqual([]);
  });

  it('throws for non-record payloads', () => {
    expect(() => readTriviaView(null)).toThrow();
    expect(() => readTriviaView('trivia')).toThrow();
    expect(() => readTriviaView(42)).toThrow();
    expect(() => readTriviaView(undefined)).toThrow();
  });
});
