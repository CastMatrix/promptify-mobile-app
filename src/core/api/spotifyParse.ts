import { ApiContractError } from '../errors/AppError';
import { isRecord } from './envelope';

export interface SpotifyLink {
  connected: boolean;
  displayName: string | null;
}

export interface SpotifyTrackMatch {
  uri: string;
  title: string;
  artist: string;
  durationMs: number;
  imageUrl: string | null;
}

export interface SpotifyPlayback {
  isPlaying: boolean;
  positionMs: number;
  track: SpotifyTrackMatch | null;
}

export interface SpotifyDevice {
  id: string;
  name: string;
  isActive: boolean;
}

export function readSpotifyLink(data: unknown): SpotifyLink {
  if (!isRecord(data) || data.connected !== true) {
    return { connected: false, displayName: null };
  }
  return {
    connected: true,
    displayName: typeof data.displayName === 'string' ? data.displayName : null,
  };
}

export function readAuthorizationUrl(data: unknown): string {
  if (!isRecord(data) || typeof data.authorizationUrl !== 'string') {
    throw new ApiContractError('Spotify did not return a sign-in link.');
  }
  const url = data.authorizationUrl.trim();
  if (!url.startsWith('https://accounts.spotify.com/')) {
    throw new ApiContractError('Spotify did not return a sign-in link.');
  }
  return url;
}

export function readSearchTracks(data: unknown): SpotifyTrackMatch[] {
  if (!isRecord(data) || !isRecord(data.tracks)) {
    return [];
  }
  const items = data.tracks.items;
  if (!Array.isArray(items)) {
    return [];
  }
  const tracks: SpotifyTrackMatch[] = [];
  for (const item of items) {
    const track = readTrack(item);
    if (track) {
      tracks.push(track);
    }
  }
  return tracks;
}

export function readSearchTrack(data: unknown): SpotifyTrackMatch | null {
  return readSearchTracks(data)[0] ?? null;
}

export function readSpotifyDevices(data: unknown): SpotifyDevice[] {
  if (!isRecord(data) || !Array.isArray(data.devices)) {
    return [];
  }
  const devices: SpotifyDevice[] = [];
  for (const item of data.devices) {
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      item.id.length === 0
    ) {
      continue;
    }
    devices.push({
      id: item.id,
      name:
        typeof item.name === 'string' && item.name.length > 0
          ? item.name
          : 'Spotify',
      isActive: item.is_active === true,
    });
  }
  return devices;
}

export function readNowPlaying(data: unknown): SpotifyPlayback | null {
  if (!isRecord(data)) {
    return null;
  }
  return {
    isPlaying: data.is_playing === true,
    positionMs: typeof data.progress_ms === 'number' ? data.progress_ms : 0,
    track: readTrack(data.item),
  };
}

function readTrack(value: unknown): SpotifyTrackMatch | null {
  if (!isRecord(value) || typeof value.uri !== 'string') {
    return null;
  }
  if (!value.uri.startsWith('spotify:track:')) {
    return null;
  }
  const artists = Array.isArray(value.artists) ? value.artists : [];
  const first = artists[0];
  const artist =
    isRecord(first) && typeof first.name === 'string' && first.name.length > 0
      ? first.name
      : 'Spotify';
  const title =
    typeof value.name === 'string' && value.name.length > 0
      ? value.name
      : 'Track';
  const durationMs =
    typeof value.duration_ms === 'number' ? value.duration_ms : 0;
  return {
    uri: value.uri,
    title,
    artist,
    durationMs,
    imageUrl: readArtworkUrl(value.album),
  };
}

function readArtworkUrl(album: unknown): string | null {
  if (!isRecord(album) || !Array.isArray(album.images)) {
    return null;
  }
  const images: { url: string; width: number }[] = [];
  for (const image of album.images) {
    if (!isRecord(image) || typeof image.url !== 'string') {
      continue;
    }
    const url = image.url.trim();
    if (!url.startsWith('https://')) {
      continue;
    }
    images.push({
      url,
      width: typeof image.width === 'number' ? image.width : 0,
    });
  }
  const sized = images.filter(image => image.width >= 200);
  if (sized.length > 0) {
    return sized.reduce((smallest, image) =>
      image.width < smallest.width ? image : smallest,
    ).url;
  }
  return images[0]?.url ?? null;
}
