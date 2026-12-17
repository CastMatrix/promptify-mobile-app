import {
  readWalkiePresence,
  readWalkieSignal,
  subjectFromAccessToken,
} from '../../features/couple/model/walkie';

const PARTNER = '22222222-2222-4222-8222-222222222222';

describe('readWalkiePresence', () => {
  it('parses join and leave payloads', () => {
    expect(readWalkiePresence({ userId: PARTNER, present: true })).toEqual({
      userId: PARTNER,
      present: true,
    });
    expect(readWalkiePresence({ userId: PARTNER, present: false })).toEqual({
      userId: PARTNER,
      present: false,
    });
  });

  it('drops malformed payloads', () => {
    expect(readWalkiePresence(null)).toBeNull();
    expect(readWalkiePresence('x')).toBeNull();
    expect(readWalkiePresence({ present: true })).toBeNull();
    expect(readWalkiePresence({ userId: '', present: true })).toBeNull();
    expect(readWalkiePresence({ userId: PARTNER, present: 'yes' })).toBeNull();
  });
});

describe('readWalkieSignal', () => {
  it('parses offer and answer with the sender', () => {
    expect(
      readWalkieSignal({ type: 'offer', sdp: 'v=0 o', fromUserId: PARTNER }),
    ).toEqual({ type: 'offer', sdp: 'v=0 o', fromUserId: PARTNER });
    expect(
      readWalkieSignal({ type: 'answer', sdp: 'v=0 a', fromUserId: PARTNER }),
    ).toEqual({ type: 'answer', sdp: 'v=0 a', fromUserId: PARTNER });
  });

  it('parses ICE candidates and the end-of-candidates null', () => {
    expect(
      readWalkieSignal({
        type: 'candidate',
        candidate: {
          candidate: 'candidate:1 1 udp 1 192.168.1.5 5000 typ host',
          sdpMid: '0',
          sdpMLineIndex: 0,
        },
        fromUserId: PARTNER,
      }),
    ).toEqual({
      type: 'candidate',
      candidate: {
        candidate: 'candidate:1 1 udp 1 192.168.1.5 5000 typ host',
        sdpMid: '0',
        sdpMLineIndex: 0,
        usernameFragment: undefined,
      },
      fromUserId: PARTNER,
    });
    expect(
      readWalkieSignal({
        type: 'candidate',
        candidate: null,
        fromUserId: PARTNER,
      }),
    ).toEqual({ type: 'candidate', candidate: null, fromUserId: PARTNER });
  });

  it('drops malformed payloads', () => {
    expect(readWalkieSignal(null)).toBeNull();
    expect(readWalkieSignal({ type: 'offer', sdp: 'v=0' })).toBeNull();
    expect(
      readWalkieSignal({ type: 'offer', sdp: '', fromUserId: PARTNER }),
    ).toBeNull();
    expect(
      readWalkieSignal({
        type: 'candidate',
        candidate: { candidate: 42 },
        fromUserId: PARTNER,
      }),
    ).toBeNull();
    expect(
      readWalkieSignal({ type: 'bogus', sdp: 'x', fromUserId: PARTNER }),
    ).toBeNull();
  });
});

describe('subjectFromAccessToken', () => {
  const segment = (value: unknown) => {
    const json = JSON.stringify(value);
    let binary = '';
    for (let i = 0; i < json.length; i += 1) {
      binary += String.fromCharCode(json.charCodeAt(i));
    }
    const btoa = (globalThis as unknown as { btoa: (value: string) => string })
      .btoa;
    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(new RegExp('=+$'), '');
  };
  const token = (payload: unknown) =>
    `${segment({ alg: 'HS256' })}.${segment(payload)}.signature`;

  it('reads the sub claim', () => {
    expect(subjectFromAccessToken(token({ sub: 'user-123', sid: 's1' }))).toBe(
      'user-123',
    );
  });

  it('returns null for missing or malformed tokens', () => {
    expect(subjectFromAccessToken(null)).toBeNull();
    expect(subjectFromAccessToken('')).toBeNull();
    expect(subjectFromAccessToken('not-a-jwt')).toBeNull();
    expect(subjectFromAccessToken(token({ sid: 's1' }))).toBeNull();
    expect(subjectFromAccessToken(token({ sub: 42 }))).toBeNull();
    expect(subjectFromAccessToken('a.!!!.c')).toBeNull();
  });
});
