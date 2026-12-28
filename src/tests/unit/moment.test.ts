import {
  pickFeatured,
  readMomentsView,
  reliveFrames,
  storyLines,
} from '../../features/couple/model/moment';

describe('keepsake helpers', () => {
  const read = (moments: object[]) => readMomentsView({ moments }).moments;

  it('files older moments by occasion and lifts their single attachment', () => {
    const [trip, rain] = read([
      {
        id: 'a',
        occasionRef: 'trip',
        mediaType: 'photo',
        mediaUrl: '/a.jpg',
      },
      { id: 'b', occasionRef: 'rain' },
    ]);
    expect(trip).toMatchObject({
      category: 'adventure',
      template: 'polaroid',
      media: [{ mediaType: 'photo', url: '/a.jpg' }],
    });
    expect(rain?.category).toBe('little');
  });

  it('features a favourite before a newer photo', () => {
    const moments = read([
      { id: 'new', mediaType: 'photo', mediaUrl: '/n.jpg' },
      { id: 'loved', partnerFavorite: true },
    ]);
    expect(pickFeatured(moments)?.id).toBe('loved');
    expect(pickFeatured([])).toBeNull();
  });

  it('spreads photos and story lines over one sequence', () => {
    const [moment] = read([
      {
        id: 'a',
        note: 'We got lost. We laughed!\nThen it rained.',
        media: [
          { mediaType: 'photo', url: '1' },
          { mediaType: 'video', url: 'v' },
          { mediaType: 'photo', url: '2' },
        ],
      },
    ]);
    expect(storyLines(moment!.note)).toHaveLength(3);
    expect(reliveFrames(moment!)).toEqual([
      { photo: '1', line: 'We got lost.' },
      { photo: '1', line: 'We laughed!' },
      { photo: '2', line: 'Then it rained.' },
    ]);
    expect(reliveFrames(read([{ id: 'b' }])[0]!)).toEqual([
      { photo: null, line: null },
    ]);
  });
});

describe('readMomentsView', () => {
  it('reads moments with photo/video and custom occasions', () => {
    const view = readMomentsView({
      moments: [
        {
          id: 'm1',
          emoji: '💍',
          title: 'Our anniversary dinner',
          note: 'The place by the lake',
          occasionRef: 'anniversary',
          occasionLabel: 'Anniversary',
          occurredAt: '2026-11-02T19:00:00.000Z',
          mediaType: 'photo',
          mediaUrl: 'signed://vinyl/x/reveal-photo/dinner.jpg',
          mine: true,
          createdAt: '2026-12-12T10:00:00.000Z',
        },
        {
          id: 'm2',
          emoji: '📚',
          title: 'Bookshop day find',
          note: null,
          occasionRef: 'occasion-1',
          occasionLabel: 'Bookshop day',
          occurredAt: '2026-12-10T12:00:00.000Z',
          mediaType: 'video',
          mediaUrl: 'signed://vinyl/x/capsule-video/rain.mp4',
          mine: false,
          createdAt: '2026-12-12T11:00:00.000Z',
        },
      ],
      occasions: [
        { id: 'occasion-1', emoji: '📚', label: 'Bookshop day', mine: false },
      ],
    });
    expect(view.moments).toHaveLength(2);
    expect(view.moments[0]).toMatchObject({
      id: 'm1',
      mediaType: 'photo',
      mediaUrl: 'signed://vinyl/x/reveal-photo/dinner.jpg',
      mine: true,
    });
    expect(view.moments[1]).toMatchObject({
      id: 'm2',
      mediaType: 'video',
      occasionLabel: 'Bookshop day',
      mine: false,
      note: null,
    });
    expect(view.occasions).toEqual([
      { id: 'occasion-1', emoji: '📚', label: 'Bookshop day', mine: false },
    ]);
  });

  it('throws on a non-record payload', () => {
    expect(() => readMomentsView('nope')).toThrow();
    expect(() => readMomentsView(null)).toThrow();
    expect(() => readMomentsView([1, 2, 3])).toThrow();
  });

  it('drops malformed items and defaults the rest', () => {
    const view = readMomentsView({
      moments: [
        { title: 'missing id' },
        'not-a-record',
        {
          id: 'ok',
          emoji: 42,
          mediaType: 'audio',
          mediaUrl: 7,
          mine: 'yes',
        },
      ],
      occasions: [
        { id: 'o1', emoji: '📚' },
        { id: 'o2', emoji: '☕', label: 'Coffee run', mine: true },
      ],
    });
    expect(view.moments).toHaveLength(1);
    expect(view.moments[0]).toMatchObject({
      id: 'ok',
      emoji: '✨',
      title: '',
      mediaType: null,
      mediaUrl: null,
      mine: false,
    });
    expect(view.occasions).toEqual([
      { id: 'o2', emoji: '☕', label: 'Coffee run', mine: true },
    ]);
    expect(readMomentsView({}).moments).toEqual([]);
    expect(readMomentsView({ moments: 'nope' }).occasions).toEqual([]);
  });
});
