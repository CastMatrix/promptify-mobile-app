import { NativeEventEmitter, NativeModules } from 'react-native';

import { getSpotifyClientId } from '../../../core/config/appConfig';
import {
  SpotifyDisabledError,
  pauseSpotifyPlayback,
  startSpotifyPlayback,
} from '../../../core/api/spotifyApi';
import { AppError } from '../../../core/errors/AppError';
import { isFeatureEnabled } from '../../../core/features/featureFlags';

export const SPOTIFY_REDIRECT_URI = 'promptify://spotify-callback';

export interface SpotifyRemoteState {
  title: string;
  artist: string;
  uri: string;
  positionMs: number;
  durationMs: number;
  paused: boolean;
}

type NativeSpotify = {
  play: (clientId: string, redirectUri: string, uri: string) => Promise<void>;
  pause: () => Promise<void>;
  addListener: (eventName: string) => void;
  removeListeners: (count: number) => void;
};

function readRemoteState(value: Object | undefined): SpotifyRemoteState | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.title !== 'string' ||
    typeof record.artist !== 'string' ||
    typeof record.uri !== 'string' ||
    typeof record.positionMs !== 'number' ||
    typeof record.durationMs !== 'number' ||
    typeof record.paused !== 'boolean'
  ) {
    return null;
  }
  return {
    title: record.title,
    artist: record.artist,
    uri: record.uri,
    positionMs: record.positionMs,
    durationMs: record.durationMs,
    paused: record.paused,
  };
}

/** The native SDK stays untouched while the server has Spotify turned off. */
function nativeModule(): NativeSpotify | null {
  if (!isFeatureEnabled('spotify')) {
    return null;
  }
  const native = NativeModules.SpotifyRemote as NativeSpotify | undefined;
  if (!native?.play || !native.pause) {
    return null;
  }
  return native;
}

export function subscribeSpotifyRemote(
  listener: (state: SpotifyRemoteState) => void,
): () => void {
  const native = nativeModule();
  if (!native) {
    return () => undefined;
  }
  const emitter = new NativeEventEmitter(NativeModules.SpotifyRemote);
  const subscription = emitter.addListener(
    'spotifyPlayerState',
    (...args: readonly Object[]) => {
      const state = readRemoteState(args[0]);
      if (state) {
        listener(state);
      }
    },
  );
  return () => subscription.remove();
}

async function playWithSdk(uri: string): Promise<void> {
  const native = nativeModule();
  const clientId = getSpotifyClientId();
  if (!native || !clientId) {
    throw new AppError(
      'spotify_sdk',
      'The Spotify app controls are not available in this build.',
    );
  }
  await native.play(clientId, SPOTIFY_REDIRECT_URI, uri);
}

export type SpotifyPlaySource = 'sdk' | 'web';

/**
 * The Spotify app plays the track. The Web API is the fallback when the
 * phone SDK cannot reach the installed Spotify app. The caller needs to
 * know which path started playback: SDK playback is reported back through
 * the native player-state subscription, while Web API playback only shows
 * up in the "currently playing" poll, so the two are reconciled differently.
 */
export async function playSpotifyTrack(
  uri: string,
): Promise<SpotifyPlaySource> {
  if (!isFeatureEnabled('spotify')) {
    throw new SpotifyDisabledError();
  }
  try {
    await playWithSdk(uri);
    return 'sdk';
  } catch (sdkError) {
    try {
      await startSpotifyPlayback(uri);
      return 'web';
    } catch (apiError) {
      if (sdkError instanceof AppError && sdkError.code === 'spotify_sdk') {
        throw apiError;
      }
      throw sdkError;
    }
  }
}

export async function pauseSpotifyTrack(): Promise<void> {
  if (!isFeatureEnabled('spotify')) {
    return;
  }
  const native = nativeModule();
  if (native && getSpotifyClientId()) {
    try {
      await native.pause();
    } catch {
      // The Web API pause still stops an active device.
    }
  }
  try {
    await pauseSpotifyPlayback();
  } catch {
    // Lifting the arm should not surface a second error after the SDK pause.
  }
}
