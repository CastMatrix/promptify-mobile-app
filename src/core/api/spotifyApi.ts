import { tokenManager } from '../auth/sessionManager';
import { apiClient } from './apiClient';
import { apiContract } from './contracts/endpoints';
import { ApiContractError, AppError } from '../errors/AppError';
import { readSuccessData } from './envelope';
import { isFeatureEnabled } from '../features/featureFlags';
import {
  readAuthorizationUrl,
  readNowPlaying,
  readSearchTracks,
  readSpotifyDevices,
  readSpotifyLink,
  type SpotifyLink,
  type SpotifyPlayback,
  type SpotifyTrackMatch,
} from './spotifyParse';

type CatalogMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

/** Thrown before any request when the server has Spotify turned off. */
export class SpotifyDisabledError extends AppError {
  constructor() {
    super('spotify_disabled', 'Spotify is not available right now.');
    this.name = 'SpotifyDisabledError';
  }
}

function assertPromptifySession(): void {
  if (!isFeatureEnabled('spotify')) {
    throw new SpotifyDisabledError();
  }
  const token = tokenManager.getAccessToken();
  if (!token || token === 'local') {
    throw new AppError(
      'spotify_session',
      'Sign in to Promptify before connecting Spotify.',
    );
  }
}

/**
 * The server mounts one route per Spotify Web API operation under /api/v1/spotify.
 * Tokens stay on the server. This forwards a catalog path such as /search.
 */
export async function callSpotifyCatalog(
  method: CatalogMethod,
  spotifyPath: string,
  options?: {
    query?: Record<string, string>;
    body?: unknown;
  },
): Promise<unknown> {
  assertPromptifySession();
  if (
    !spotifyPath.startsWith('/') ||
    spotifyPath.includes('..') ||
    spotifyPath.includes('://') ||
    spotifyPath.includes('?')
  ) {
    throw new ApiContractError('That Spotify path is not valid.');
  }
  const response = await apiClient.request({
    method,
    url: `/api/v1/spotify${spotifyPath}`,
    params: options?.query,
    data: options?.body,
  });
  return readSuccessData(response.data);
}

export async function fetchSpotifyLink(): Promise<SpotifyLink> {
  assertPromptifySession();
  const response = await apiClient.get(apiContract.spotify.connection.path);
  return readSpotifyLink(readSuccessData(response.data));
}

export async function connectSpotify(): Promise<string> {
  assertPromptifySession();
  const response = await apiClient.post(apiContract.spotify.connect.path);
  return readAuthorizationUrl(readSuccessData(response.data));
}

export async function disconnectSpotify(): Promise<void> {
  assertPromptifySession();
  await apiClient.delete(apiContract.spotify.disconnect.path);
}

export async function searchSpotifyTracks(
  query: string,
): Promise<SpotifyTrackMatch[]> {
  assertPromptifySession();
  const q = query.trim();
  if (q.length === 0) {
    return [];
  }
  const response = await apiClient.get(apiContract.spotify.search.path, {
    params: {
      q,
      type: 'track',
      limit: '8',
    },
  });
  return readSearchTracks(readSuccessData(response.data));
}

export async function saveSpotifyTrack(uri: string): Promise<void> {
  assertPromptifySession();
  await apiClient.put(apiContract.spotify.library.path, null, {
    params: { uris: uri },
  });
}

export async function fetchSpotifyDevices() {
  assertPromptifySession();
  const response = await apiClient.get(apiContract.spotify.devices.path);
  return readSpotifyDevices(readSuccessData(response.data));
}

/**
 * Spotify plays on the user's active device. With no active device, the
 * same call returns 404, so an available device id is sent explicitly.
 */
export async function startSpotifyPlayback(uri: string): Promise<void> {
  assertPromptifySession();
  const devices = await fetchSpotifyDevices();
  const device = devices.find(item => item.isActive) ?? devices[0];
  if (!device) {
    throw new AppError(
      'spotify_device',
      'Spotify has no computer, web player, or speaker available. The phone app plays through the Spotify SDK.',
    );
  }
  await apiClient.put(
    apiContract.spotify.play.path,
    { uris: [uri] },
    { params: { device_id: device.id } },
  );
}

export async function pauseSpotifyPlayback(): Promise<void> {
  assertPromptifySession();
  await apiClient.put(apiContract.spotify.pause.path);
}

export async function fetchSpotifyNowPlaying(): Promise<SpotifyPlayback | null> {
  assertPromptifySession();
  const response = await apiClient.get(
    apiContract.spotify.currentlyPlaying.path,
  );
  return readNowPlaying(readSuccessData(response.data));
}
