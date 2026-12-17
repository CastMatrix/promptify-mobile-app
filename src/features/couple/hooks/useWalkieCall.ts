import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MediaStream,
  RTCIceCandidate,
  RTCPeerConnection,
  mediaDevices,
  type MediaStreamTrack,
  type RTCRtpSender,
} from 'react-native-webrtc';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { tokenManager } from '../../../core/auth/sessionManager';
import { requestMicrophonePermission } from '../../../core/permissions/permissions';
import {
  WALKIE_ICE_SERVERS,
  WALKIE_JOIN_EVENT,
  WALKIE_LEAVE_EVENT,
  WALKIE_PRESENCE_EVENT,
  WALKIE_SIGNAL_EVENT,
  readWalkiePresence,
  readWalkieSignal,
  subjectFromAccessToken,
  type WalkieIceCandidateInit,
  type WalkieSignalMessage,
} from '../model/walkie';

export type WalkiePhase =
  | 'connecting'
  | 'waiting'
  | 'live'
  | 'denied'
  | 'error';

export interface WalkieCall {
  phase: WalkiePhase;
  partnerPresent: boolean;
  transmitting: boolean;
  partnerTransmitting: boolean;
  soundOn: boolean;
  remoteStreamURL: string | null;
  pressToTalk: () => void;
  releaseToTalk: () => void;
  toggleSound: () => void;
  retry: () => void;
}

const FALLBACK_OFFER_MS = 4_000;
const RECONNECT_DELAY_MS = 1_000;
const STATS_POLL_MS = 250;
/** Inbound bytes per poll window above which the partner counts as transmitting. */
const SPEAKING_BYTES_THRESHOLD = 40;
/** Header audio level above which the partner counts as transmitting. */
const SPEAKING_LEVEL_THRESHOLD = 0.02;

/**
 * Live walkie-talkie voice over WebRTC. Opening the screen joins presence;
 * the phone that was already here offers, the newcomer answers (with a
 * polite-peer rollback if both offer at once). The sender track is detached
 * until push-to-talk is held, so the partner only hears you while you
 * transmit — and their track mute events drive the speaking indicator.
 */
export function useWalkieCall(): WalkieCall {
  const [phase, setPhase] = useState<WalkiePhase>('connecting');
  const [partnerPresent, setPartnerPresent] = useState(false);
  const [transmitting, setTransmitting] = useState(false);
  const [partnerTransmitting, setPartnerTransmitting] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [remoteStreamURL, setRemoteStreamURL] = useState<string | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const senderRef = useRef<RTCRtpSender | null>(null);
  const transmittingRef = useRef(false);
  const localStreamRef = useRef<MediaStream | null>(null);
  const localTrackRef = useRef<MediaStreamTrack | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const remoteTracksRef = useRef<MediaStreamTrack[]>([]);
  const pendingCandidatesRef = useRef<WalkieIceCandidateInit[]>([]);
  const makingOfferRef = useRef(false);
  const mountedRef = useRef(false);
  const joinedRef = useRef(false);
  const partnerIdRef = useRef<string | null>(null);
  const partnerPresentRef = useRef(false);
  const initiatorRef = useRef(false);
  const ownIdRef = useRef<string | null>(null);
  const soundOnRef = useRef(true);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const statsTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevInboundBytesRef = useRef(0);
  const phaseRef = useRef<WalkiePhase>('connecting');

  const setPhaseBoth = useCallback((next: WalkiePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const clearFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const stopStatsPolling = useCallback(() => {
    if (statsTimerRef.current) {
      clearInterval(statsTimerRef.current);
      statsTimerRef.current = null;
    }
    prevInboundBytesRef.current = 0;
  }, []);

  // Remote track mute events are unreliable on this platform, so the
  // speaking indicator follows the actual inbound audio flow instead:
  // the header audio level when present, else the received-byte delta.
  const startStatsPolling = useCallback(() => {
    stopStatsPolling();
    statsTimerRef.current = setInterval(() => {
      const pc = pcRef.current;
      if (!pc) {
        return;
      }
      void pc
        .getStats()
        .then(report => {
          let level: number | undefined;
          let bytes: number | undefined;
          report.forEach((entry: unknown) => {
            const record = entry as unknown as Record<string, unknown>;
            if (
              record.type === 'inbound-rtp' &&
              (record.mediaType === 'audio' || record.kind === 'audio')
            ) {
              if (typeof record.audioLevel === 'number') {
                level = record.audioLevel;
              }
              if (typeof record.bytesReceived === 'number') {
                bytes = record.bytesReceived;
              }
            }
          });
          const delta =
            bytes !== undefined
              ? bytes - prevInboundBytesRef.current
              : undefined;
          if (bytes !== undefined) {
            prevInboundBytesRef.current = bytes;
          }
          const speaking =
            level !== undefined
              ? level > SPEAKING_LEVEL_THRESHOLD
              : delta !== undefined && delta > SPEAKING_BYTES_THRESHOLD;
          setPartnerTransmitting(speaking);
        })
        .catch(() => undefined);
    }, STATS_POLL_MS);
  }, [stopStatsPolling]);

  const sendSignal = useCallback((signal: WalkieSignalMessage) => {
    void realtimeClient
      .request(WALKIE_SIGNAL_EVENT, signal)
      .catch(() => undefined);
  }, []);

  const sendPresence = useCallback((present: boolean) => {
    void realtimeClient
      .request(present ? WALKIE_JOIN_EVENT : WALKIE_LEAVE_EVENT)
      .catch(() => undefined);
  }, []);

  const isPolite = useCallback(() => {
    const own = ownIdRef.current;
    const partner = partnerIdRef.current;
    return Boolean(own && partner && own < partner);
  }, []);

  const flushCandidates = useCallback(() => {
    const pc = pcRef.current;
    if (!pc || !pc.remoteDescription) {
      return;
    }
    const queued = pendingCandidatesRef.current;
    pendingCandidatesRef.current = [];
    queued.forEach(init => {
      void pc.addIceCandidate(new RTCIceCandidate(init)).catch(() => undefined);
    });
  }, []);

  const gateSenderOff = useCallback(async () => {
    if (!transmittingRef.current && senderRef.current) {
      await senderRef.current.replaceTrack(null).catch(() => undefined);
    }
  }, []);

  const maybeOffer = useCallback(
    (force = false) => {
      const pc = pcRef.current;
      if (
        !mountedRef.current ||
        !partnerPresentRef.current ||
        !pc ||
        makingOfferRef.current ||
        pc.signalingState !== 'stable'
      ) {
        return;
      }
      if (!force && !initiatorRef.current) {
        return;
      }
      makingOfferRef.current = true;
      setPhaseBoth('connecting');
      gateSenderOff()
        .then(() => pc.createOffer())
        .then(offer => pc.setLocalDescription(offer))
        .then(() => {
          const sdp = pcRef.current?.localDescription?.sdp;
          if (sdp) {
            sendSignal({ type: 'offer', sdp });
          }
        })
        .catch(() => undefined)
        .finally(() => {
          makingOfferRef.current = false;
        });
    },
    [gateSenderOff, sendSignal, setPhaseBoth],
  );

  const scheduleFallbackOffer = useCallback(() => {
    clearFallbackTimer();
    fallbackTimerRef.current = setTimeout(() => {
      fallbackTimerRef.current = null;
      maybeOffer(true);
    }, FALLBACK_OFFER_MS);
  }, [clearFallbackTimer, maybeOffer]);

  const teardownPeer = useCallback(() => {
    stopStatsPolling();
    const pc = pcRef.current;
    pcRef.current = null;
    senderRef.current = null;
    pendingCandidatesRef.current = [];
    makingOfferRef.current = false;
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      try {
        pc.close();
      } catch {
        // Already closed.
      }
    }
    const remoteStream = remoteStreamRef.current;
    remoteTracksRef.current.forEach(track => {
      remoteStream?.removeTrack(track);
      track.stop();
    });
    remoteTracksRef.current = [];
    setPartnerTransmitting(false);
    setRemoteStreamURL(null);
  }, [stopStatsPolling]);

  const scheduleReconnect = useCallback(() => {
    clearReconnectTimer();
    if (!mountedRef.current || !partnerPresentRef.current) {
      return;
    }
    setPhaseBoth('connecting');
    reconnectTimerRef.current = setTimeout(() => {
      reconnectTimerRef.current = null;
      if (!mountedRef.current || !partnerPresentRef.current) {
        return;
      }
      // Rebuild a fresh peer connection, then renegotiate like a new join.
      teardownPeer();
      ensurePeerConnectionRef.current?.();
      if (initiatorRef.current) {
        maybeOffer(true);
      } else {
        scheduleFallbackOffer();
      }
    }, RECONNECT_DELAY_MS);
  }, [
    clearReconnectTimer,
    maybeOffer,
    scheduleFallbackOffer,
    setPhaseBoth,
    teardownPeer,
  ]);

  const ensurePeerConnection = useCallback(() => {
    if (pcRef.current) {
      return pcRef.current;
    }
    const pc = new RTCPeerConnection({ iceServers: WALKIE_ICE_SERVERS });
    pcRef.current = pc;

    pc.onicecandidate = event => {
      const candidate = (
        event as unknown as { candidate: RTCIceCandidate | null }
      ).candidate;
      if (!candidate) {
        sendSignal({ type: 'candidate', candidate: null });
        return;
      }
      sendSignal({
        type: 'candidate',
        candidate: {
          candidate: candidate.candidate,
          sdpMid: candidate.sdpMid ?? null,
          sdpMLineIndex: candidate.sdpMLineIndex ?? null,
        },
      });
    };

    pc.ontrack = event => {
      const track = (event as unknown as { track: MediaStreamTrack }).track;
      if (!remoteStreamRef.current) {
        remoteStreamRef.current = new MediaStream();
      }
      const stream = remoteStreamRef.current;
      stream.addTrack(track);
      remoteTracksRef.current.push(track);
      track.enabled = soundOnRef.current;
      setRemoteStreamURL(stream.toURL());
    };

    pc.onconnectionstatechange = () => {
      const state = pcRef.current?.connectionState;
      if (state === 'connected') {
        clearReconnectTimer();
        clearFallbackTimer();
        setPhaseBoth('live');
        startStatsPolling();
      } else if (state === 'failed') {
        scheduleReconnect();
      }
    };

    const localStream = localStreamRef.current;
    if (localStream) {
      localStream.getTracks().forEach(track => {
        const sender = pc.addTrack(track, localStream);
        if (track === localTrackRef.current) {
          senderRef.current = sender;
          // Push-to-talk gate: nothing is sent until the button is held.
          // (track.enabled=false alone still streams silence on Android.)
          if (!transmittingRef.current) {
            void sender.replaceTrack(null).catch(() => undefined);
          }
        }
      });
    }
    return pc;
  }, [
    clearFallbackTimer,
    clearReconnectTimer,
    scheduleReconnect,
    sendSignal,
    setPhaseBoth,
    startStatsPolling,
  ]);

  const ensurePeerConnectionRef = useRef(ensurePeerConnection);
  ensurePeerConnectionRef.current = ensurePeerConnection;

  const handleSignal = useCallback(
    async (message: WalkieSignalMessage) => {
      const pc = ensurePeerConnection();
      if (message.type === 'offer') {
        const collision =
          makingOfferRef.current || pc.signalingState !== 'stable';
        if (collision && !isPolite()) {
          return;
        }
        if (collision) {
          await pc
            .setLocalDescription({ type: 'rollback', sdp: '' })
            .catch(() => undefined);
        }
        await pc.setRemoteDescription({ type: 'offer', sdp: message.sdp });
        flushCandidates();
        await gateSenderOff();
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        const sdp = pcRef.current?.localDescription?.sdp;
        if (sdp) {
          sendSignal({ type: 'answer', sdp });
        }
        return;
      }
      if (message.type === 'answer') {
        if (pc.signalingState !== 'have-local-offer') {
          return;
        }
        await pc.setRemoteDescription({ type: 'answer', sdp: message.sdp });
        flushCandidates();
        return;
      }
      // candidate
      if (!message.candidate) {
        return;
      }
      if (!pc.remoteDescription) {
        pendingCandidatesRef.current.push(message.candidate);
        return;
      }
      await pc.addIceCandidate(new RTCIceCandidate(message.candidate));
    },
    [
      ensurePeerConnection,
      flushCandidates,
      gateSenderOff,
      isPolite,
      sendSignal,
    ],
  );

  const init = useCallback(async () => {
    ownIdRef.current = subjectFromAccessToken(tokenManager.getAccessToken());
    const allowed = await requestMicrophonePermission();
    if (!mountedRef.current) {
      return;
    }
    if (!allowed) {
      setPhaseBoth('denied');
      return;
    }
    let stream: MediaStream;
    try {
      stream = await mediaDevices.getUserMedia({
        // The library's constraint typings lag its runtime audio options.
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } as never,
      });
    } catch {
      if (mountedRef.current) {
        setPhaseBoth('error');
      }
      return;
    }
    if (!mountedRef.current) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    localStreamRef.current = stream;
    const track = stream.getAudioTracks()[0] ?? stream.getTracks()[0] ?? null;
    localTrackRef.current = track;
    ensurePeerConnection();
    joinedRef.current = true;
    sendPresence(true);
    setPhaseBoth(partnerPresentRef.current ? 'connecting' : 'waiting');
    if (partnerPresentRef.current) {
      scheduleFallbackOffer();
    }
  }, [ensurePeerConnection, scheduleFallbackOffer, sendPresence, setPhaseBoth]);

  useEffect(() => {
    mountedRef.current = true;
    void init();

    const unsubscribePresence = realtimeClient.on(
      WALKIE_PRESENCE_EVENT,
      payload => {
        const presence = readWalkiePresence(payload);
        if (!presence) {
          return;
        }
        partnerIdRef.current = presence.userId;
        if (presence.present) {
          const wasPresent = partnerPresentRef.current;
          partnerPresentRef.current = true;
          setPartnerPresent(true);
          if (!wasPresent) {
            // They joined an already-open screen: we are the caller.
            initiatorRef.current = true;
            clearFallbackTimer();
            ensurePeerConnection();
            maybeOffer(true);
          }
        } else {
          partnerPresentRef.current = false;
          initiatorRef.current = false;
          setPartnerPresent(false);
          clearFallbackTimer();
          clearReconnectTimer();
          teardownPeer();
          if (phaseRef.current !== 'denied' && phaseRef.current !== 'error') {
            setPhaseBoth('waiting');
          }
        }
      },
    );

    const unsubscribeSignal = realtimeClient.on(
      WALKIE_SIGNAL_EVENT,
      payload => {
        const signal = readWalkieSignal(payload);
        if (!signal) {
          return;
        }
        partnerIdRef.current = signal.fromUserId;
        if (!partnerPresentRef.current) {
          partnerPresentRef.current = true;
          setPartnerPresent(true);
        }
        void handleSignal(signal).catch(() => {
          if (mountedRef.current) {
            scheduleReconnect();
          }
        });
      },
    );

    const unsubscribeConnect = realtimeClient.onConnect(() => {
      if (!mountedRef.current || !joinedRef.current) {
        return;
      }
      sendPresence(true);
      if (partnerPresentRef.current) {
        if (initiatorRef.current) {
          maybeOffer(true);
        } else {
          scheduleFallbackOffer();
        }
      }
    });

    return () => {
      mountedRef.current = false;
      unsubscribePresence();
      unsubscribeSignal();
      unsubscribeConnect();
      clearFallbackTimer();
      clearReconnectTimer();
      stopStatsPolling();
      if (joinedRef.current) {
        sendPresence(false);
        joinedRef.current = false;
      }
      teardownPeer();
      localStreamRef.current?.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
      localTrackRef.current = null;
    };
    // init and the callbacks are stable refs by design; run once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pressToTalk = useCallback(() => {
    const track = localTrackRef.current;
    const sender = senderRef.current;
    if (!track || !sender) {
      return;
    }
    transmittingRef.current = true;
    void sender.replaceTrack(track).catch(() => undefined);
    setTransmitting(true);
  }, []);

  const releaseToTalk = useCallback(() => {
    transmittingRef.current = false;
    void senderRef.current?.replaceTrack(null).catch(() => undefined);
    setTransmitting(false);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundOn(previous => {
      const next = !previous;
      soundOnRef.current = next;
      remoteTracksRef.current.forEach(track => {
        track.enabled = next;
      });
      return next;
    });
  }, []);

  const retry = useCallback(() => {
    if (phaseRef.current !== 'denied' && phaseRef.current !== 'error') {
      return;
    }
    setPhaseBoth('connecting');
    void init();
  }, [init, setPhaseBoth]);

  return {
    phase,
    partnerPresent,
    transmitting,
    partnerTransmitting,
    soundOn,
    remoteStreamURL,
    pressToTalk,
    releaseToTalk,
    toggleSound,
    retry,
  };
}
