import {
  decideWinnerIndex,
  readDecideView,
} from '../../features/couple/model/decision';

describe('readDecideView', () => {
  it('parses a full viewer-relative payload, keeping partner secrets null', () => {
    expect(
      readDecideView({
        ideas: [
          {
            id: 'idea-1',
            title: 'Cook at home',
            mine: true,
            revealed: false,
            createdAt: '2026-12-13T10:00:00Z',
          },
          {
            id: 'idea-2',
            title: null,
            mine: false,
            revealed: false,
            createdAt: '2026-12-13T10:01:00Z',
          },
        ],
        ask: { kind: 'spin', byMe: false, accepted: true },
        lastWinnerId: null,
        spinRound: 2,
      }),
    ).toEqual({
      ideas: [
        {
          id: 'idea-1',
          title: 'Cook at home',
          mine: true,
          revealed: false,
          createdAt: '2026-12-13T10:00:00Z',
        },
        {
          id: 'idea-2',
          title: null,
          mine: false,
          revealed: false,
          createdAt: '2026-12-13T10:01:00Z',
        },
      ],
      ask: { kind: 'spin', byMe: false, accepted: true },
      lastWinnerId: null,
      spinRound: 2,
    });
  });

  it('defaults missing pieces and drops malformed ideas', () => {
    expect(readDecideView({})).toEqual({
      ideas: [],
      ask: null,
      lastWinnerId: null,
      spinRound: 0,
    });
    expect(
      readDecideView({
        ideas: [{ title: 'no id' }, { id: 'ok', title: 42, mine: 'yes' }],
        ask: { kind: 'sideways', byMe: true, accepted: true },
        spinRound: -3,
      }),
    ).toEqual({
      ideas: [
        { id: 'ok', title: null, mine: false, revealed: false, createdAt: '' },
      ],
      ask: null,
      lastWinnerId: null,
      spinRound: 0,
    });
  });

  it('rejects non-object payloads', () => {
    expect(() => readDecideView('nope')).toThrow();
    expect(() => readDecideView(null)).toThrow();
  });
});

describe('decideWinnerIndex', () => {
  const view = {
    ideas: [
      { id: 'a', title: 'One', mine: true, revealed: true, createdAt: '' },
      { id: 'b', title: 'Two', mine: false, revealed: true, createdAt: '' },
    ],
    ask: null,
    lastWinnerId: 'b',
    spinRound: 1,
  };

  it('locates the winner in slice order', () => {
    expect(decideWinnerIndex(view)).toBe(1);
    expect(decideWinnerIndex({ ...view, lastWinnerId: 'a' })).toBe(0);
  });

  it('reports -1 without a winner or for a stale id', () => {
    expect(decideWinnerIndex({ ...view, lastWinnerId: null })).toBe(-1);
    expect(decideWinnerIndex({ ...view, lastWinnerId: 'gone' })).toBe(-1);
  });
});
