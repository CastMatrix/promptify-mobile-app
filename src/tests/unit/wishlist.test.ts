import {
  filterWishes,
  readWishlistView,
  sortWishes,
  wishDaysUntil,
  type WishView,
} from '../../features/couple/model/wishlist';

function wish(
  partial: Partial<WishView> & Pick<WishView, 'id' | 'title'>,
): WishView {
  return {
    description: null,
    category: 'experiences',
    ownership: 'both',
    visibility: 'shared',
    priority: 'soon',
    status: 'dreamed',
    targetDate: null,
    estimatedBudget: null,
    currency: null,
    location: null,
    personalNote: null,
    coverUrl: null,
    mediaUrls: [],
    mine: true,
    addedBy: 'me',
    mutual: false,
    matchId: null,
    reactions: [],
    commentCount: 0,
    canEdit: true,
    canDelete: true,
    surprise: null,
    memoryId: null,
    plannedAt: null,
    completedAt: null,
    createdAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
    ...partial,
  };
}

describe('wishlist model', () => {
  it('reads a board and drops surprise when the server hides it', () => {
    const view = readWishlistView({
      wishes: [
        {
          id: 'w1',
          title: 'Beach picnic',
          surprise: null,
        },
      ],
      statistics: {
        total: 1,
        completed: 0,
        pending: 1,
        percent: 0,
        categories: {},
      },
      matches: [],
    });
    expect(view.wishes[0]?.title).toBe('Beach picnic');
    expect(view.wishes[0]?.surprise).toBeNull();
  });

  it('filters mutual and completed wishes', () => {
    const wishes = [
      wish({ id: '1', title: 'A', mutual: true }),
      wish({ id: '2', title: 'B', status: 'completed' }),
    ];
    expect(filterWishes(wishes, 'mutual').map(item => item.id)).toEqual(['1']);
    expect(filterWishes(wishes, 'completed').map(item => item.id)).toEqual([
      '2',
    ]);
  });

  it('sorts by priority and target date', () => {
    const wishes = [
      wish({
        id: '1',
        title: 'Soon',
        priority: 'soon',
        targetDate: '2026-12-30',
      }),
      wish({
        id: '2',
        title: 'Must',
        priority: 'must',
        targetDate: '2026-12-22',
      }),
    ];
    expect(sortWishes(wishes, 'priority').map(item => item.id)).toEqual([
      '2',
      '1',
    ]);
    expect(sortWishes(wishes, 'target').map(item => item.id)).toEqual([
      '2',
      '1',
    ]);
  });

  it('counts local days until a target date', () => {
    expect(wishDaysUntil('2026-12-26', new Date(2026, 11, 24))).toBe(2);
    expect(wishDaysUntil('2026-12-20', new Date(2026, 11, 24))).toBe(-4);
  });
});
