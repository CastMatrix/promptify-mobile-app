import {
  readAuthorizationUrl,
  readNowPlaying,
  readSearchTrack,
  readSearchTracks,
  readSpotifyDevices,
  readSpotifyLink,
} from '../../core/api/spotifyParse';

describe('spotify responses', () => {
  it('reads a linked account without tokens', () => {
    expect(
      readSpotifyLink({
        connected: true,
        displayName: 'Aarav',
        spotifyUserId: 'abc',
      }),
    ).toEqual({ connected: true, displayName: 'Aarav' });
  });

  it('reads the first track from a search', () => {
    expect(
      readSearchTrack({
        tracks: {
          items: [
            {
              uri: 'spotify:track:123',
              name: 'Holocene',
              duration_ms: 337000,
              artists: [{ name: 'Bon Iver' }],
            },
          ],
        },
      }),
    ).toEqual({
      uri: 'spotify:track:123',
      title: 'Holocene',
      artist: 'Bon Iver',
      durationMs: 337000,
      imageUrl: null,
    });
    expect(
      readSearchTracks({
        tracks: {
          items: [
            {
              uri: 'spotify:track:123',
              name: 'Holocene',
              duration_ms: 337000,
              artists: [{ name: 'Bon Iver' }],
            },
            { uri: 'not-a-track' },
          ],
        },
      }),
    ).toHaveLength(1);
  });

  it('uses the album image that fits the vinyl label', () => {
    expect(
      readSearchTrack({
        tracks: {
          items: [
            {
              uri: 'spotify:track:123',
              name: 'Holocene',
              duration_ms: 337000,
              artists: [{ name: 'Bon Iver' }],
              album: {
                images: [
                  {
                    url: 'https://i.scdn.co/image/large',
                    width: 640,
                  },
                  {
                    url: 'https://i.scdn.co/image/label',
                    width: 300,
                  },
                  {
                    url: 'https://i.scdn.co/image/tiny',
                    width: 64,
                  },
                ],
              },
            },
          ],
        },
      })?.imageUrl,
    ).toBe('https://i.scdn.co/image/label');
  });

  it('reads an empty player as nothing playing', () => {
    expect(readNowPlaying(null)).toBeNull();
    expect(
      readNowPlaying({
        is_playing: true,
        progress_ms: 1200,
        item: {
          uri: 'spotify:track:123',
          name: 'Holocene',
          duration_ms: 1000,
          artists: [{ name: 'Bon Iver' }],
        },
      })?.isPlaying,
    ).toBe(true);
  });

  it('keeps devices that have an id and prefers none when the list is empty', () => {
    expect(
      readSpotifyDevices({
        devices: [
          { id: '', name: 'Missing', is_active: false },
          { id: 'phone1', name: 'OPPO', is_active: false },
          { id: 'desk1', name: 'Computer', is_active: true },
        ],
      }),
    ).toEqual([
      { id: 'phone1', name: 'OPPO', isActive: false },
      { id: 'desk1', name: 'Computer', isActive: true },
    ]);
    expect(readSpotifyDevices({})).toEqual([]);
  });

  it('accepts only a Spotify accounts link', () => {
    expect(
      readAuthorizationUrl({
        authorizationUrl: 'https://accounts.spotify.com/authorize?client_id=1',
      }),
    ).toContain('accounts.spotify.com');
    expect(() =>
      readAuthorizationUrl({ authorizationUrl: 'https://example.com' }),
    ).toThrow('Spotify did not return a sign-in link.');
  });
});
