import {
  downsampleStrokes,
  readDailyQuestion,
  readMemory,
  readMemoryList,
} from '../../features/couple/model/memoryParse';
import type { Stroke } from '../../features/couple/model/types';

const doodlePayload = {
  id: 'm1',
  kind: 'doodle',
  title: 'Doodle for Bala',
  createdAt: '2026-12-11T10:00:00.000Z',
  authorId: 'u1',
  note: 'for you',
  strokes: [
    {
      id: 's1',
      color: '#FF6B6B',
      width: 6,
      points: [
        { x: 1, y: 2 },
        { x: 3, y: 4 },
      ],
    },
  ],
  reaction: { emoji: '❤️' },
  snap: null,
};

describe('readMemory', () => {
  it('reads a doodle memory with strokes and reaction', () => {
    expect(readMemory(doodlePayload)).toEqual({
      id: 'm1',
      kind: 'doodle',
      title: 'Doodle for Bala',
      createdAt: '2026-12-11T10:00:00.000Z',
      authorId: 'u1',
      note: 'for you',
      strokes: [
        {
          id: 's1',
          color: '#FF6B6B',
          width: 6,
          points: [
            { x: 1, y: 2 },
            { x: 3, y: 4 },
          ],
        },
      ],
      reactionEmoji: '❤️',
      snap: null,
    });
  });

  it('reads a snap memory with its preset and no strokes', () => {
    const memory = readMemory({
      ...doodlePayload,
      kind: 'snap',
      strokes: null,
      reaction: null,
      snap: { id: 'window', label: 'Window light', color: '#FFD7B5' },
    });
    expect(memory.kind).toBe('snap');
    expect(memory.strokes).toEqual([]);
    expect(memory.snap).toEqual({
      id: 'window',
      label: 'Window light',
      color: '#FFD7B5',
      photoUrl: null,
      voice: null,
    });
    expect(memory.reactionEmoji).toBeNull();
  });

  it('reads a real snap photo with its signed URL', () => {
    const memory = readMemory({
      ...doodlePayload,
      kind: 'snap',
      strokes: null,
      reaction: null,
      snap: {
        id: 'photo',
        label: 'Snap for Bala',
        color: '#000000',
        photoUrl: 'https://storage.test/vinyl/home/snap-photo/x.jpg',
      },
    });
    expect(memory.snap?.photoUrl).toBe(
      'https://storage.test/vinyl/home/snap-photo/x.jpg',
    );
  });

  it('reads a snap voice note with URL, duration and waveform', () => {
    const memory = readMemory({
      ...doodlePayload,
      kind: 'snap',
      strokes: null,
      reaction: null,
      snap: {
        id: 'photo',
        label: 'Snap for Bala',
        color: '#000000',
        photoUrl: 'https://storage.test/vinyl/home/snap-photo/x.jpg',
        voice: {
          url: 'https://storage.test/vinyl/home/voice-note/y.m4a',
          durationMs: 4200,
          waveform: [0.2, 0.8, 'loud', 0.5],
        },
      },
    });
    expect(memory.snap?.voice).toEqual({
      url: 'https://storage.test/vinyl/home/voice-note/y.m4a',
      durationMs: 4200,
      waveform: [0.2, 0.8, 0.5],
    });
  });

  it('rejects malformed memories', () => {
    expect(() => readMemory({ kind: 'doodle' })).toThrow();
    expect(() => readMemory({ ...doodlePayload, kind: 'hologram' })).toThrow();
    expect(() =>
      readMemory({
        ...doodlePayload,
        strokes: [
          { id: 's', color: '#FFF', width: 6, points: [{ x: 'a', y: 1 }] },
        ],
      }),
    ).toThrow();
  });
});

describe('readMemoryList', () => {
  it('reads the bare array the list endpoint sends as data', () => {
    const list = readMemoryList([doodlePayload]);
    expect(list).toHaveLength(1);
    expect(list[0]?.id).toBe('m1');
  });

  it('also tolerates a wrapped items shape', () => {
    const list = readMemoryList({
      items: [doodlePayload],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    expect(list).toHaveLength(1);
    expect(list[0]?.id).toBe('m1');
  });

  it('rejects a payload without items', () => {
    expect(() => readMemoryList({ data: [] })).toThrow();
  });
});

describe('readDailyQuestion', () => {
  it('reads a locked question before answering', () => {
    expect(
      readDailyQuestion({
        number: 43,
        prompt: 'What made you smile today?',
        streak: 3,
        yourAnswer: null,
        partnerAnswer: null,
        partnerHasAnswered: true,
        locked: true,
      }),
    ).toEqual({
      number: 43,
      prompt: 'What made you smile today?',
      streak: 3,
      yourAnswer: null,
      partnerAnswer: null,
      partnerHasAnswered: true,
      locked: true,
    });
  });

  it('reads both answers after submitting', () => {
    const question = readDailyQuestion({
      number: 43,
      prompt: 'What made you smile today?',
      streak: 4,
      yourAnswer: 'Your text at lunch',
      partnerAnswer: 'The train window light',
      partnerHasAnswered: true,
      locked: false,
    });
    expect(question.yourAnswer).toBe('Your text at lunch');
    expect(question.partnerAnswer).toBe('The train window light');
    expect(question.locked).toBe(false);
  });

  it('rejects malformed question payloads', () => {
    expect(() => readDailyQuestion({ prompt: 'p' })).toThrow();
    expect(() => readDailyQuestion(null)).toThrow();
  });
});

describe('downsampleStrokes', () => {
  const strokeWith = (count: number): Stroke => ({
    id: 's',
    color: '#FF6B6B',
    width: 6,
    points: Array.from({ length: count }, (_, i) => ({ x: i, y: i })),
  });

  it('leaves short strokes untouched', () => {
    const stroke = strokeWith(10);
    expect(downsampleStrokes([stroke])).toEqual([stroke]);
  });

  it('caps long strokes at the limit and keeps both endpoints', () => {
    const [sampled] = downsampleStrokes([strokeWith(1200)]);
    expect(sampled?.points.length).toBeLessThanOrEqual(500);
    expect(sampled?.points[0]).toEqual({ x: 0, y: 0 });
    expect(sampled?.points[sampled.points.length - 1]).toEqual({
      x: 1199,
      y: 1199,
    });
  });
});
