import { AppState, type NativeEventSubscription } from 'react-native';
import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

import { getEnv } from '../config/appConfig';
import { tokenManager } from '../auth/sessionManager';
import { AppError } from '../errors/AppError';
import { isRecord } from '../api/envelope';
import { useFeatureFlagStore } from '../features/featureFlags';
import { logger } from '../logging/logger';
import {
  offsetFromSamples,
  setServerOffset,
  type ClockSample,
} from './serverClock';

export type RealtimeStatus = 'off' | 'connecting' | 'connected' | 'offline';

const ACK_TIMEOUT_MS = 6000;
const UNAUTHORIZED = 'unauthorized';

export const useRealtimeStatus = create<{ status: RealtimeStatus }>(() => ({
  status: 'off',
}));

function setStatus(status: RealtimeStatus): void {
  useRealtimeStatus.setState({ status });
}

function hasServerSession(): boolean {
  const token = tokenManager.getAccessToken();
  return Boolean(token && token !== 'local');
}

function unwrapAck<T>(response: unknown): T {
  if (isRecord(response) && response.ok === true) {
    return response.data as T;
  }
  const error =
    isRecord(response) && isRecord(response.error) ? response.error : {};
  const code = typeof error.code === 'string' ? error.code : 'realtime';
  const message =
    typeof error.message === 'string' && error.message.length <= 180
      ? error.message
      : 'Your partner could not be reached. Try again.';
  throw new AppError(code, message);
}

type Listener = (payload: unknown) => void;

/**
 * One Socket.IO connection for the signed-in user. It stays connected while the app is
 * in the foreground and disconnects in the background, so the server knows to send a
 * push notification instead.
 */
class RealtimeClient {
  private socket: Socket | null = null;
  private users = 0;
  private appState: NativeEventSubscription | null = null;
  private readonly listeners = new Map<string, Set<Listener>>();
  private readonly connectHandlers = new Set<() => void>();
  private refreshing = false;

  acquire(): () => void {
    this.users += 1;
    this.ensureLifecycle();
    this.open();
    return () => {
      this.users = Math.max(0, this.users - 1);
      if (this.users === 0) {
        this.close();
      }
    };
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  on(event: string, listener: Listener): () => void {
    const set = this.listeners.get(event) ?? new Set<Listener>();
    set.add(listener);
    this.listeners.set(event, set);
    this.socket?.on(event, listener);
    return () => {
      set.delete(listener);
      this.socket?.off(event, listener);
    };
  }

  /** Runs on every (re)connect, which is when state must be resynced. */
  onConnect(handler: () => void): () => void {
    this.connectHandlers.add(handler);
    if (this.socket?.connected) {
      handler();
    }
    return () => {
      this.connectHandlers.delete(handler);
    };
  }

  /** Fire-and-forget emit for high-frequency live events such as co-draw points. */
  emit(event: string, payload?: unknown): void {
    const socket = this.socket;
    if (!socket?.connected) {
      return;
    }
    if (payload === undefined) {
      socket.emit(event);
      return;
    }
    socket.emit(event, payload);
  }

  async request<T>(event: string, payload?: unknown): Promise<T> {
    const socket = this.socket;
    if (!socket?.connected) {
      throw new AppError('realtime_offline', 'You are offline right now.');
    }
    const response: unknown =
      payload === undefined
        ? await socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event)
        : await socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event, payload);
    return unwrapAck<T>(response);
  }

  private enabled(): boolean {
    const {
      vinylRecords,
      locationSharing,
      batteryTogether,
      walkieTalkie,
      coupleTrivia,
      telepathy,
      scratchOff,
      splitSnap,
      coDraw,
      wishlist,
      memoryMap,
    } = useFeatureFlagStore.getState().features;
    return (
      (vinylRecords ||
        locationSharing ||
        batteryTogether ||
        walkieTalkie ||
        coupleTrivia ||
        telepathy ||
        scratchOff ||
        splitSnap ||
        coDraw ||
        wishlist ||
        memoryMap) &&
      hasServerSession()
    );
  }

  private ensureLifecycle(): void {
    if (this.appState) {
      return;
    }
    this.appState = AppState.addEventListener('change', state => {
      if (state === 'active') {
        this.open();
      } else if (state === 'background') {
        this.socket?.disconnect();
        setStatus('offline');
      }
    });
  }

  private open(): void {
    if (this.users === 0 || !this.enabled()) {
      setStatus('off');
      return;
    }
    if (this.socket) {
      if (!this.socket.connected) {
        setStatus('connecting');
        this.socket.connect();
      }
      return;
    }
    const socket = io(getEnv().API_BASE_URL, {
      path: useFeatureFlagStore.getState().realtimePath,
      transports: ['websocket'],
      auth: callback => callback({ token: tokenManager.getAccessToken() }),
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10_000,
    });
    this.socket = socket;
    setStatus('connecting');
    socket.on('connect', () => {
      setStatus('connected');
      this.syncClock().catch(() => undefined);
      this.connectHandlers.forEach(handler => handler());
    });
    socket.on('disconnect', () => {
      setStatus('offline');
    });
    socket.on('connect_error', error => {
      setStatus('offline');
      if (error.message === UNAUTHORIZED) {
        this.refreshAndRetry();
      }
    });
    this.listeners.forEach((set, event) => {
      set.forEach(listener => socket.on(event, listener));
    });
  }

  private refreshAndRetry(): void {
    if (this.refreshing) {
      return;
    }
    this.refreshing = true;
    tokenManager
      .refresh()
      .then(() => {
        this.socket?.connect();
      })
      .catch(error => {
        logger.warn('Realtime sign-in failed', {
          error: error instanceof Error ? error.message : String(error),
        });
      })
      .finally(() => {
        this.refreshing = false;
      });
  }

  private async syncClock(): Promise<void> {
    const samples: ClockSample[] = [];
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const sentAt = Date.now();
      const data = await this.request<{ serverTime: number }>('time:sync');
      samples.push({
        sentAt,
        receivedAt: Date.now(),
        serverTime: data.serverTime,
      });
    }
    const offset = offsetFromSamples(samples);
    if (offset !== null) {
      setServerOffset(offset);
    }
  }

  private close(): void {
    this.socket?.removeAllListeners();
    this.socket?.disconnect();
    this.socket = null;
    setStatus('off');
  }
}

export const realtimeClient = new RealtimeClient();
