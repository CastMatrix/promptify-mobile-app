import {
  readAppConfig,
  DISABLED_CONFIG,
} from '../../core/features/featureFlags';
import {
  readPartnerHome,
  readPlayback,
  readRecord,
  readSyncSnapshot,
  readUploadTicket,
} from '../../features/vinyl/model/vinylParse';
import {
  isInviteCode,
  normalizeInviteCode,
} from '../../features/vinyl/model/inviteCode';
import { initials } from '../../features/couple/model/initials';

const summary = {
  id: 'rec',
  title: 'When I Miss You',
  labelText: 'For you',
  labelColor: '#BE185D',
  coverPhotoUrl: '/api/v1/storage/local/abc',
  status: 'sent',
  direction: 'received',
  from: { id: 'maya', name: 'Maya' },
  trackCount: 2,
  totalDurationMs: 21_000,
  hasReveal: true,
  sentAt: '2026-12-10T10:00:00.000Z',
  firstPlayedAt: null,
  completedAt: null,
};

const audio = (id: string, side: string, position: number) => ({
  id,
  side,
  position,
  title: id,
  durationMs: 10_500,
  contentType: 'audio/mp4',
  audioUrl: `https://media.example/${id}`,
});

describe('vinyl responses', () => {
  it('reads a record with ordered sides and a locked reveal', () => {
    const record = readRecord({
      ...summary,
      sides: { A: [audio('a2', 'A', 2), audio('a1', 'A', 1)], B: [] },
      reveal: { locked: true, message: null, photoUrl: null },
    });
    expect(record.sides.A.map(item => item.id)).toEqual(['a1', 'a2']);
    expect(record.sides.B).toEqual([]);
    expect(record.reveal).toEqual({
      locked: true,
      message: null,
      photoUrl: null,
    });
    expect(record.direction).toBe('received');
  });

  it('rejects a record without an id', () => {
    expect(() => readRecord({ ...summary, id: 7 })).toThrow();
  });

  it('reads playback state and ignores unknown statuses', () => {
    const state = {
      recordId: 'rec',
      side: 'A',
      trackId: 'a1',
      status: 'paused',
      positionMs: 1200,
      startedAt: 99,
      revision: 3,
      updatedBy: 'maya',
      serverTime: 100,
    };
    expect(readPlayback(state)).toMatchObject({
      status: 'paused',
      revision: 3,
    });
    expect(readPlayback({ ...state, status: 'scratching' })).toBeNull();
    expect(
      readSyncSnapshot({
        session: state,
        partnerListening: true,
        partnerRecordId: 'rec',
      }),
    ).toMatchObject({ partnerListening: true, partnerRecordId: 'rec' });
  });

  it('keeps only string headers on an upload ticket', () => {
    expect(
      readUploadTicket({
        key: 'homes/h/track-audio/x.m4a',
        uploadUrl: '/api/v1/storage/local/t',
        method: 'PUT',
        headers: { 'Content-Type': 'audio/mp4', bogus: 4 },
      }).headers,
    ).toEqual({ 'Content-Type': 'audio/mp4' });
  });

  it('reads a pending home with its invite code', () => {
    expect(
      readPartnerHome({
        status: 'pending',
        inviteCode: 'K7P-92X',
        you: { id: 'u1', name: 'Aarav', role: 'creator' },
        partner: null,
      }),
    ).toEqual({
      status: 'pending',
      inviteCode: 'K7P-92X',
      youId: 'u1',
      youName: 'Aarav',
      youAvatarUrl: null,
      partnerName: null,
      partnerAvatarUrl: null,
      moods: { yours: null, partner: null },
    });
  });

  it('reads a linked home with both names', () => {
    expect(
      readPartnerHome({
        status: 'linked',
        inviteCode: null,
        you: {
          id: 'u2',
          name: 'Diya Sharma',
          role: 'invited',
          avatarUrl: '/api/v1/storage/local/diya.png',
        },
        partner: {
          id: 'u1',
          name: 'Aarav',
          role: 'creator',
          avatarUrl: '/api/v1/storage/local/aarav.png',
        },
        moods: {
          yours: { emoji: '💼', label: 'Busy', note: null },
          partner: { emoji: '😴', label: 'Sleepy', note: 'early night' },
        },
      }),
    ).toEqual({
      status: 'linked',
      inviteCode: null,
      youId: 'u2',
      youName: 'Diya Sharma',
      youAvatarUrl: '/api/v1/storage/local/diya.png',
      partnerName: 'Aarav',
      partnerAvatarUrl: '/api/v1/storage/local/aarav.png',
      moods: {
        yours: { emoji: '💼', label: 'Busy', note: null },
        partner: { emoji: '😴', label: 'Sleepy', note: 'early night' },
      },
    });
  });
});

describe('initials', () => {
  it('uses one letter for a single name and two for a full name', () => {
    expect(initials('Rajeni')).toBe('R');
    expect(initials('Diya Sharma')).toBe('DS');
    expect(initials('Mary Ann Smith')).toBe('MS');
    expect(initials('  administrator  ')).toBe('A');
    expect(initials('')).toBe('?');
  });
});

describe('invite codes', () => {
  it('accepts codes in the server format, ignoring case and spaces', () => {
    expect(isInviteCode('K7P-92X')).toBe(true);
    expect(isInviteCode(' qwp-vco ')).toBe(true);
    expect(normalizeInviteCode(' qwp-vco ')).toBe('QWP-VCO');
  });

  it('rejects codes without the dash or with the wrong length', () => {
    expect(isInviteCode('K7P92X')).toBe(false);
    expect(isInviteCode('K7P-92')).toBe(false);
    expect(isInviteCode('K7P-92XX')).toBe(false);
    expect(isInviteCode('')).toBe(false);
  });
});

describe('app config flags', () => {
  it('keeps everything off when the server is silent', () => {
    expect(readAppConfig(null)).toEqual(DISABLED_CONFIG);
  });

  it('only turns Listen Together on with vinyl records', () => {
    const config = readAppConfig({
      features: { spotify: false, vinylRecords: false, listenTogether: true },
    });
    expect(config.features).toEqual({
      spotify: false,
      vinylRecords: false,
      listenTogether: false,
      locationSharing: false,
      batteryTogether: false,
      walkieTalkie: false,
      coupleTrivia: false,
      telepathy: false,
      scratchOff: false,
      splitSnap: false,
      coDraw: false,
      wishlist: false,
      memoryMap: false,
    });
    expect(config.vinyl).toBeNull();
  });

  it('reads vinyl limits and the realtime path when enabled', () => {
    const config = readAppConfig({
      features: { spotify: true, vinylRecords: true, listenTogether: true },
      realtime: { enabled: true, path: '/socket.io' },
      vinyl: {
        maxTracksPerSide: 4,
        maxRecordsPerHome: 8,
        maxTrackDurationMs: 600_000,
        maxAudioBytes: 1,
        maxImageBytes: 2,
      },
    });
    expect(config.features.spotify).toBe(true);
    expect(config.realtimePath).toBe('/socket.io');
    expect(config.vinyl?.maxTracksPerSide).toBe(4);
    expect(config.vinyl?.maxRecordsPerHome).toBe(8);
  });
});
