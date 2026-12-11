import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { isRecord } from '../../../core/api/envelope';
import { useFeature } from '../../../core/features/featureFlags';
import { serverNow } from '../../../core/realtime/serverClock';
import {
  realtimeClient,
  useRealtimeStatus,
} from '../../../core/realtime/socketClient';
import { logger } from '../../../core/logging/logger';
import { vinylAudio } from '../audio/vinylAudio';
import { isPartner, partnerActionText } from '../model/partner';
import {
  advanceAfterTrack,
  applyCommand,
  findTrack,
  isNewer,
  livePosition,
} from '../model/playback';
import type {
  PlaybackCommand,
  PlaybackState,
  VinylRecord,
  VinylSide,
} from '../model/types';
import { readPlayback, readSyncSnapshot } from '../model/vinylParse';

const PLAYBACK_EVENTS = [
  'play',
  'pause',
  'resume',
  'seek',
  'track',
  'side',
  'stop',
] as const;

/** Beyond this the two phones are audibly apart, so the speaker is re-seeked. */
const DRIFT_LIMIT_MS = 450;
const DRIFT_CHECK_MS = 2000;
/** The partner whose action started a track advances it; the other phone waits this long. */
const ADVANCE_FALLBACK_MS = 1500;

export type RecordEnding = 'finished' | null;

export interface ListenTogether {
  state: PlaybackState | null;
  shared: boolean;
  connected: boolean;
  together: boolean;
  partnerNotice: string | null;
  ending: RecordEnding;
  play: (trackId: string, positionMs?: number) => void;
  pause: () => void;
  resume: () => void;
  seek: (positionMs: number) => void;
  changeTrack: (trackId: string) => void;
  flip: (side: VinylSide) => void;
  stop: () => void;
}

function commandPayload(command: PlaybackCommand): Record<string, unknown> {
  const payload: Record<string, unknown> = { ...command };
  delete payload.type;
  return payload;
}

/**
 * One turntable shared by both partners. Actions apply on this phone at once, then the
 * server orders them and tells the other phone. When the record is a draft, Listen
 * Together is off, or the phone is offline, the turntable plays on this phone only.
 */
export function useListenTogether(
  record: VinylRecord | undefined,
  onFinished: (record: VinylRecord) => void,
): ListenTogether {
  const listenTogether = useFeature('listenTogether');
  const status = useRealtimeStatus(current => current.status);
  const connected = status === 'connected';
  const shared = Boolean(record && listenTogether && record.status === 'sent');

  const [state, setState] = useState<PlaybackState | null>(null);
  const [partnerHere, setPartnerHere] = useState(false);
  const [partnerNotice, setPartnerNotice] = useState<string | null>(null);
  const [ending, setEnding] = useState<RecordEnding>(null);
  const stateRef = useRef<PlaybackState | null>(null);
  const recordRef = useRef(record);
  recordRef.current = record;
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;

  const commit = useCallback((next: PlaybackState | null) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const adoptServer = useCallback(
    (incoming: PlaybackState | null, force = false) => {
      const current = recordRef.current;
      if (!current) {
        return;
      }
      if (!incoming || incoming.recordId !== current.id) {
        if (force || incoming) {
          commit(null);
        }
        return;
      }
      if (force || isNewer(incoming, stateRef.current)) {
        commit(incoming);
      }
    },
    [commit],
  );

  const resync = useCallback(async () => {
    try {
      const snapshot = readSyncSnapshot(
        await realtimeClient.request('vinyl:sync'),
      );
      const current = recordRef.current;
      if (!current) {
        return;
      }
      setPartnerHere(
        snapshot.partnerListening && snapshot.partnerRecordId === current.id,
      );
      const local = stateRef.current;
      if (snapshot.session?.recordId === current.id) {
        adoptServer(snapshot.session, true);
      } else if (local?.status === 'playing' && local.trackId) {
        // Played while offline: bring the partner in at the same spot.
        const duration = findTrack(current, local.trackId)?.durationMs ?? 0;
        const command: PlaybackCommand = {
          type: 'play',
          recordId: current.id,
          side: local.side,
          trackId: local.trackId,
          positionMs: livePosition(local, serverNow(), duration),
        };
        adoptServer(
          readPlayback(
            await realtimeClient.request(
              `vinyl:${command.type}`,
              commandPayload(command),
            ),
          ),
          true,
        );
      }
    } catch (error) {
      logger.warn('Listen Together sync failed', {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }, [adoptServer]);

  const dispatch = useCallback(
    (command: PlaybackCommand) => {
      const current = recordRef.current;
      if (!current) {
        return;
      }
      setEnding(null);
      commit(
        applyCommand(stateRef.current, command, current, serverNow(), null),
      );
      if (!shared || !realtimeClient.isConnected()) {
        return;
      }
      realtimeClient
        .request(`vinyl:${command.type}`, commandPayload(command))
        .then(response => adoptServer(readPlayback(response)))
        .catch(() => {
          resync().catch(() => undefined);
        });
    },
    [adoptServer, commit, resync, shared],
  );

  const recordId = record?.id ?? '';

  // Joining and leaving the shared turntable, and catching up after a reconnect.
  useEffect(() => {
    if (!shared || !recordId) {
      return undefined;
    }
    const announce = () => {
      realtimeClient
        .request('vinyl:listening', { recordId })
        .catch(() => undefined);
      resync().catch(() => undefined);
    };
    const offConnect = realtimeClient.onConnect(announce);
    const offPresence = realtimeClient.on('vinyl:presence', payload => {
      const current = recordRef.current;
      if (!isRecord(payload) || !current) {
        return;
      }
      const userId = typeof payload.userId === 'string' ? payload.userId : null;
      if (isPartner(current, userId)) {
        setPartnerHere(payload.recordId === current.id);
      }
    });
    const offPlayback = PLAYBACK_EVENTS.map(type =>
      realtimeClient.on(`vinyl:${type}`, payload => {
        const incoming = readPlayback(payload);
        const current = recordRef.current;
        if (!incoming || !current) {
          return;
        }
        adoptServer(incoming);
        if (
          incoming.recordId === current.id &&
          isPartner(current, incoming.updatedBy)
        ) {
          const ranOut =
            type === 'stop' &&
            incoming.positionMs >=
              (findTrack(current, incoming.trackId)?.durationMs ?? 0) - 500;
          if (!ranOut) {
            setEnding(null);
            setPartnerNotice(partnerActionText(type));
          }
        }
      }),
    );
    return () => {
      offConnect();
      offPresence();
      offPlayback.forEach(off => off());
      if (realtimeClient.isConnected()) {
        realtimeClient
          .request('vinyl:listening', { recordId: null })
          .catch(() => undefined);
      }
      setPartnerHere(false);
    };
  }, [adoptServer, recordId, resync, shared]);

  useEffect(() => {
    if (!partnerNotice) {
      return undefined;
    }
    const timer = setTimeout(() => setPartnerNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [partnerNotice]);

  // The speaker follows the shared state.
  useEffect(() => {
    const track = record ? findTrack(record, state?.trackId ?? null) : null;
    if (!state || !track || state.status === 'stopped') {
      vinylAudio.stop().catch(() => undefined);
      return undefined;
    }
    const expected = () => livePosition(state, serverNow(), track.durationMs);
    if (state.status === 'paused') {
      vinylAudio.pauseAt(track.audioUrl, expected()).catch(() => undefined);
      return undefined;
    }
    vinylAudio.playFrom(track.audioUrl, expected()).catch(() => undefined);
    if (!shared) {
      return undefined;
    }
    const timer = setInterval(() => {
      const drift = Math.abs(vinylAudio.currentPosition() - expected());
      if (vinylAudio.isPlaying() && drift > DRIFT_LIMIT_MS) {
        vinylAudio.playFrom(track.audioUrl, expected()).catch(() => undefined);
      }
    }, DRIFT_CHECK_MS);
    return () => clearInterval(timer);
  }, [record, shared, state]);

  // What happens when a track runs out.
  useEffect(() => {
    let fallback: ReturnType<typeof setTimeout> | null = null;
    const off = vinylAudio.onEnd(url => {
      const current = recordRef.current;
      const playing = stateRef.current;
      const track = current
        ? findTrack(current, playing?.trackId ?? null)
        : null;
      if (!current || !playing || !track || track.audioUrl !== url) {
        return;
      }
      const advance = advanceAfterTrack(current, track.id);
      if (!advance) {
        return;
      }
      const partnerLeads = shared && isPartner(current, playing.updatedBy);
      if (advance.kind === 'finished') {
        if (partnerLeads) {
          commit({
            ...playing,
            status: 'stopped',
            positionMs: track.durationMs,
          });
        } else {
          dispatch({ type: 'stop', recordId: current.id });
        }
        setEnding('finished');
        finishedRef.current(current);
        return;
      }
      const lead = () => {
        if (stateRef.current?.revision !== playing.revision) {
          return;
        }
        if (advance.kind === 'next-track') {
          dispatch({
            type: 'track',
            recordId: current.id,
            trackId: advance.track.id,
          });
          return;
        }
        // End of this side: flip the record over and keep playing the
        // other side, so the whole record plays through.
        dispatch({ type: 'side', recordId: current.id, side: advance.side });
        dispatch({
          type: 'play',
          recordId: current.id,
          side: advance.side,
          trackId: advance.track.id,
          positionMs: 0,
        });
      };
      if (partnerLeads) {
        fallback = setTimeout(lead, ADVANCE_FALLBACK_MS);
      } else {
        lead();
      }
    });
    return () => {
      off();
      if (fallback) {
        clearTimeout(fallback);
      }
    };
  }, [commit, dispatch, shared]);

  useEffect(
    () => () => {
      vinylAudio.stop().catch(() => undefined);
    },
    [],
  );

  const actions = useMemo(
    () => ({
      play: (trackId: string, positionMs = 0) => {
        const track = record ? findTrack(record, trackId) : null;
        if (track) {
          dispatch({
            type: 'play',
            recordId,
            side: track.side,
            trackId,
            positionMs,
          });
        }
      },
      pause: () => dispatch({ type: 'pause', recordId }),
      resume: () => dispatch({ type: 'resume', recordId }),
      seek: (positionMs: number) =>
        dispatch({ type: 'seek', recordId, positionMs }),
      changeTrack: (trackId: string) =>
        dispatch({ type: 'track', recordId, trackId }),
      flip: (side: VinylSide) => dispatch({ type: 'side', recordId, side }),
      stop: () => dispatch({ type: 'stop', recordId }),
    }),
    [dispatch, record, recordId],
  );

  return {
    state,
    shared,
    connected,
    together: shared && connected && partnerHere,
    partnerNotice,
    ending,
    ...actions,
  };
}
