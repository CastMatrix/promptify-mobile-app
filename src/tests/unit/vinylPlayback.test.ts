import {
  advanceAfterTrack,
  applyCommand,
  armForPosition,
  isFinalTrack,
  isNewer,
  livePosition,
  nextTrackOnSide,
  ON_RECORD,
  positionForArm,
} from '../../features/vinyl/model/playback';
import {
  isPartner,
  partnerActionText,
} from '../../features/vinyl/model/partner';
import type {
  PlaybackState,
  VinylRecord,
  VinylTrack,
} from '../../features/vinyl/model/types';
import { offsetFromSamples } from '../../core/realtime/serverClock';

function track(
  id: string,
  side: 'A' | 'B',
  position: number,
  durationMs = 10_000,
): VinylTrack {
  return {
    id,
    side,
    position,
    title: id,
    durationMs,
    contentType: 'audio/mp4',
    audioUrl: `https://media.example/${id}.m4a`,
  };
}

const record: VinylRecord = {
  id: 'rec',
  title: 'When I Miss You',
  labelText: null,
  labelColor: '#C2410C',
  coverPhotoUrl: null,
  status: 'sent',
  direction: 'received',
  from: { id: 'maya', name: 'Maya' },
  trackCount: 3,
  totalDurationMs: 30_000,
  hasReveal: true,
  sentAt: '2026-12-10T10:00:00.000Z',
  firstPlayedAt: null,
  completedAt: null,
  sides: {
    A: [track('a1', 'A', 1), track('a2', 'A', 2)],
    B: [track('b1', 'B', 1)],
  },
  reveal: { locked: true, message: null, photoUrl: null },
};

const playing: PlaybackState = {
  recordId: 'rec',
  side: 'A',
  trackId: 'a1',
  status: 'playing',
  positionMs: 2000,
  startedAt: 1_000_000,
  revision: 4,
  updatedBy: 'maya',
};

describe('vinyl playback model', () => {
  it('advances a playing needle with server time and stops at the end of the track', () => {
    expect(livePosition(playing, 1_003_000, 10_000)).toBe(5000);
    expect(livePosition(playing, 1_100_000, 10_000)).toBe(10_000);
    expect(
      livePosition({ ...playing, status: 'paused' }, 1_003_000, 10_000),
    ).toBe(2000);
  });

  it('maps the tonearm between the outer groove and the label', () => {
    expect(armForPosition(0, 10_000)).toBeCloseTo(ON_RECORD);
    expect(armForPosition(10_000, 10_000)).toBeCloseTo(1);
    expect(positionForArm(armForPosition(4000, 10_000), 10_000)).toBe(4000);
    expect(positionForArm(0.3, 10_000)).toBe(0);
  });

  it('pauses at the live position and resumes from there', () => {
    const paused = applyCommand(
      playing,
      { type: 'pause', recordId: 'rec' },
      record,
      1_001_500,
      null,
    );
    expect(paused).toMatchObject({
      status: 'paused',
      positionMs: 3500,
      startedAt: 1_001_500,
    });
    const resumed = applyCommand(
      paused,
      { type: 'resume', recordId: 'rec' },
      record,
      1_009_000,
      null,
    );
    expect(resumed).toMatchObject({ status: 'playing', positionMs: 3500 });
  });

  it('restarts a finished track on resume', () => {
    const ended = {
      ...playing,
      status: 'stopped' as const,
      positionMs: 10_000,
    };
    expect(
      applyCommand(
        ended,
        { type: 'resume', recordId: 'rec' },
        record,
        1_000_000,
        null,
      ),
    ).toMatchObject({ status: 'playing', positionMs: 0 });
  });

  it('keeps playing across a track change and cues side B when flipped', () => {
    expect(
      applyCommand(
        playing,
        { type: 'track', recordId: 'rec', trackId: 'a2' },
        record,
        1_000_000,
        null,
      ),
    ).toMatchObject({ trackId: 'a2', status: 'playing', positionMs: 0 });
    expect(
      applyCommand(
        playing,
        { type: 'side', recordId: 'rec', side: 'B' },
        record,
        1_000_000,
        null,
      ),
    ).toMatchObject({ side: 'B', trackId: 'b1', status: 'stopped' });
  });

  it('ignores commands for another record or unknown tracks', () => {
    expect(
      applyCommand(
        playing,
        { type: 'pause', recordId: 'other' },
        record,
        1_000_000,
        null,
      ),
    ).toBe(playing);
    expect(
      applyCommand(
        null,
        {
          type: 'play',
          recordId: 'rec',
          side: 'A',
          trackId: 'zz',
          positionMs: 0,
        },
        record,
        1,
        null,
      ),
    ).toBeNull();
  });

  it('only lets a higher revision replace the state', () => {
    expect(isNewer({ ...playing, revision: 5 }, playing)).toBe(true);
    expect(isNewer({ ...playing, revision: 4 }, playing)).toBe(false);
    expect(isNewer(playing, null)).toBe(true);
  });

  it('knows when a side or the whole record is over', () => {
    expect(nextTrackOnSide(record, 'a1')?.id).toBe('a2');
    expect(nextTrackOnSide(record, 'a2')).toBeNull();
    expect(isFinalTrack(record, 'a2')).toBe(false);
    expect(isFinalTrack(record, 'b1')).toBe(true);
    expect(
      isFinalTrack({ ...record, sides: { A: record.sides.A, B: [] } }, 'a2'),
    ).toBe(true);
  });

  it('plays through a side, flips to the other side, then finishes', () => {
    expect(advanceAfterTrack(record, 'a1')).toMatchObject({
      kind: 'next-track',
      track: { id: 'a2' },
    });
    expect(advanceAfterTrack(record, 'a2')).toMatchObject({
      kind: 'flip-side',
      side: 'B',
      track: { id: 'b1' },
    });
    expect(advanceAfterTrack(record, 'b1')).toEqual({ kind: 'finished' });
    expect(
      advanceAfterTrack(
        { ...record, sides: { A: record.sides.A, B: [] } },
        'a2',
      ),
    ).toEqual({ kind: 'finished' });
    expect(advanceAfterTrack(record, 'missing')).toBeNull();
  });

  it('tells the partner apart using the record direction', () => {
    expect(isPartner(record, 'maya')).toBe(true);
    expect(isPartner(record, 'me')).toBe(false);
    expect(isPartner({ ...record, direction: 'sent' }, 'maya')).toBe(false);
    expect(isPartner({ ...record, direction: 'sent' }, 'sam')).toBe(true);
    expect(partnerActionText('pause')).toBe('Your partner paused the record.');
    expect(partnerActionText('sync')).toBeNull();
  });
});

describe('server clock', () => {
  it('trusts the sample with the shortest round trip', () => {
    expect(
      offsetFromSamples([
        { sentAt: 0, receivedAt: 400, serverTime: 5000 },
        { sentAt: 1000, receivedAt: 1040, serverTime: 6020 },
      ]),
    ).toBe(5000);
    expect(offsetFromSamples([])).toBeNull();
  });
});
