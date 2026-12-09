import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, PanResponder, Pressable, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import {
  connectSpotify,
  fetchSpotifyLink,
  fetchSpotifyNowPlaying,
  saveSpotifyTrack,
  searchSpotifyTracks,
} from '../../../core/api/spotifyApi';
import type {
  SpotifyLink,
  SpotifyTrackMatch,
} from '../../../core/api/spotifyParse';
import { AppError } from '../../../core/errors/AppError';
import { AppInput, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import { useCoupleStore } from '../store/useCoupleStore';
import {
  pauseSpotifyTrack,
  playSpotifyTrack,
  subscribeSpotifyRemote,
} from '../spotify/spotifyRemote';

type SideId = 'A' | 'B';

type Track = {
  id: string;
  uri: string;
  title: string;
  artist: string;
  durationMs: number;
  by: string;
};

type Side = {
  id: SideId;
  title: string;
  color: string;
  ink: string;
  tracks: Track[];
};

const SIDE_LOOK: Record<SideId, { title: string; color: string; ink: string }> =
  {
    A: { title: 'Us', color: '#FF6B6B', ink: '#FFF8F2' },
    B: { title: 'Later', color: '#A78BFA', ink: '#FFF8F2' },
  };

const DISC = 208;
const CX = DISC / 2;
const PIVOT_X = DISC + 18;
const PIVOT_Y = 34;
const ARM_H = 118;
const REST_DEG = -22;
const PLAY_DEG = 20;

function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function noticeFrom(error: unknown): string {
  if (error instanceof AppError) {
    return error.userMessage;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return 'Spotify could not play this song.';
}

function DiscFace({ side }: { side: Side }) {
  const grooves = [0.9, 0.82, 0.74, 0.66, 0.58, 0.5];
  return (
    <View style={{ width: DISC, height: DISC }}>
      <Svg width={DISC} height={DISC}>
        <Circle cx={CX} cy={CX} r={CX} fill="#141210" />
        <Circle
          cx={CX}
          cy={CX}
          r={CX - 5}
          fill="none"
          stroke="#3F3832"
          strokeWidth={7}
        />
        {grooves.map(scale => (
          <Circle
            key={scale}
            cx={CX}
            cy={CX}
            r={CX * scale}
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth={1}
          />
        ))}
        <Path
          d={`M ${CX - 54} ${CX - 48} A 78 78 0 0 1 ${CX + 36} ${CX - 58}`}
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={7}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      <View
        style={{
          position: 'absolute',
          width: 84,
          height: 84,
          borderRadius: 42,
          left: CX - 42,
          top: CX - 42,
          backgroundColor: side.color,
          borderWidth: 3,
          borderColor: '#F6E7C1',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
        }}
      >
        <AppText variant="caption" color={side.ink}>
          {`Side ${side.id}`}
        </AppText>
        <AppText variant="label" color={side.ink}>
          {side.title}
        </AppText>
        <View
          style={{
            width: 7,
            height: 7,
            borderRadius: 4,
            backgroundColor: '#141210',
            marginTop: 2,
          }}
        />
      </View>
    </View>
  );
}

export function MixtapeVinyl() {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const you = useCoupleStore(state => state.you);
  const [sideId, setSideId] = useState<SideId>('A');
  const [saved, setSaved] = useState<Record<SideId, Track[]>>({
    A: [],
    B: [],
  });
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SpotifyTrackMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [link, setLink] = useState<SpotifyLink | null>(null);
  const [playback, setPlayback] = useState<SpotifyTrackMatch | null>(null);
  const [positionMs, setPositionMs] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const linkRef = useRef(link);
  const startedPlayback = useRef(false);
  linkRef.current = link;
  const flipping = useRef(false);
  const cuedRef = useRef(false);
  const placedRef = useRef(false);
  const dragStart = useRef(0);
  const reducedRef = useRef(reduced);
  const spin = useSharedValue(0);
  const arm = useSharedValue(0);
  const turn = useSharedValue(1);
  cuedRef.current = activeId !== null;
  reducedRef.current = reduced;

  const side = useMemo<Side>(
    () => ({
      id: sideId,
      ...SIDE_LOOK[sideId],
      tracks: saved[sideId],
    }),
    [saved, sideId],
  );
  const active = side.tracks.find(track => track.id === activeId) ?? null;

  const applySide = useCallback((next: SideId) => {
    setSideId(next);
  }, []);
  const unlockFlip = useCallback(() => {
    flipping.current = false;
  }, []);
  const settleArm = useCallback(() => {
    setPlaying(placedRef.current);
  }, []);
  const liftArm = useCallback(() => {
    setPlaying(false);
    placedRef.current = false;
    cancelAnimation(arm);
    arm.value = withTiming(0, {
      duration: reducedRef.current ? 1 : 320,
      easing: Easing.out(Easing.cubic),
    });
  }, [arm]);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: () => cuedRef.current,
      onMoveShouldSetPanResponderCapture: () => cuedRef.current,
      onStartShouldSetPanResponder: () => cuedRef.current,
      onMoveShouldSetPanResponder: () => cuedRef.current,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        cancelAnimation(arm);
        dragStart.current = arm.value;
        placedRef.current = false;
        setPlaying(false);
      },
      onPanResponderMove: (_event, gesture) => {
        const next = dragStart.current - gesture.dx / 110;
        arm.value = Math.min(1, Math.max(0, next));
      },
      onPanResponderRelease: () => {
        const placed = cuedRef.current && arm.value >= 0.72;
        placedRef.current = placed;
        arm.value = withTiming(
          placed ? 1 : 0,
          {
            duration: reducedRef.current ? 1 : 340,
            easing: Easing.out(Easing.cubic),
          },
          finished => {
            if (finished) {
              runOnJS(settleArm)();
            }
          },
        );
      },
    }),
  ).current;

  useEffect(() => {
    if (!spinning || reduced) {
      cancelAnimation(spin);
      return;
    }
    cancelAnimation(spin);
    const current = ((spin.value % 360) + 360) % 360;
    spin.value = current;
    spin.value = withRepeat(
      withTiming(current + 360, { duration: 2800, easing: Easing.linear }),
      -1,
      false,
    );
  }, [reduced, spin, spinning]);

  useEffect(() => {
    let cancel = false;
    const load = async () => {
      try {
        const next = await fetchSpotifyLink();
        if (!cancel) {
          setLink(next);
        }
      } catch {
        if (!cancel) {
          setLink({ connected: false, displayName: null });
        }
      }
    };
    void load();
    const subscription = AppState.addEventListener('change', next => {
      if (next === 'active') {
        void load();
      }
    });
    return () => {
      cancel = true;
      subscription.remove();
    };
  }, []);

  useEffect(
    () =>
      subscribeSpotifyRemote(state => {
        setPlayback({
          uri: state.uri,
          title: state.title,
          artist: state.artist,
          durationMs: state.durationMs,
        });
        setPositionMs(state.positionMs);
        if (startedPlayback.current) {
          setSpinning(!state.paused);
        }
      }),
    [],
  );

  useEffect(() => {
    if (!playing || !active) {
      setSpinning(false);
      if (startedPlayback.current) {
        startedPlayback.current = false;
        void pauseSpotifyTrack();
      }
      return;
    }
    let cancel = false;
    const track = active;
    void (async () => {
      setNotice(null);
      try {
        const current = linkRef.current ?? (await fetchSpotifyLink());
        if (cancel) {
          return;
        }
        setLink(current);
        if (!current.connected) {
          throw new AppError(
            'spotify_link',
            'Connect Spotify, then set the arm down again.',
          );
        }
        await playSpotifyTrack(track.uri);
        if (cancel) {
          await pauseSpotifyTrack();
          return;
        }
        startedPlayback.current = true;
        setPlayback({
          uri: track.uri,
          title: track.title,
          artist: track.artist,
          durationMs: track.durationMs,
        });
        setPositionMs(0);
        setSpinning(true);
      } catch (error) {
        if (cancel) {
          return;
        }
        startedPlayback.current = false;
        setNotice(noticeFrom(error));
        setSpinning(false);
        setPlaying(false);
        placedRef.current = false;
        arm.value = withTiming(0, {
          duration: reducedRef.current ? 1 : 320,
          easing: Easing.out(Easing.cubic),
        });
      }
    })();
    return () => {
      cancel = true;
    };
  }, [active, arm, playing]);

  useEffect(() => {
    if (!spinning) {
      return;
    }
    const tick = () => {
      void fetchSpotifyNowPlaying()
        .then(now => {
          if (!now) {
            return;
          }
          setPositionMs(now.positionMs);
          if (now.track) {
            setPlayback(now.track);
          }
          if (now.isPlaying || now.positionMs > 0) {
            setSpinning(now.isPlaying);
          }
        })
        .catch(() => undefined);
    };
    const id = setInterval(tick, 2000);
    return () => clearInterval(id);
  }, [spinning]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));
  const armStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${REST_DEG + (PLAY_DEG - REST_DEG) * arm.value}deg` },
    ],
  }));
  const turnStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1000 },
      { rotateY: `${(1 - turn.value) * 86}deg` },
    ],
  }));

  const chooseSide = (next: SideId) => {
    if (next === sideId || flipping.current) {
      return;
    }
    flipping.current = true;
    setActiveId(null);
    liftArm();
    const half = reduced ? 1 : 320;
    turn.value = withTiming(
      0,
      { duration: half, easing: Easing.in(Easing.cubic) },
      finished => {
        if (!finished) {
          runOnJS(unlockFlip)();
          return;
        }
        runOnJS(applySide)(next);
        turn.value = withTiming(
          1,
          { duration: half, easing: Easing.out(Easing.cubic) },
          () => {
            runOnJS(unlockFlip)();
          },
        );
      },
    );
  };

  const chooseTrack = (track: Track) => {
    liftArm();
    setActiveId(current => (current === track.id ? null : track.id));
  };

  const runSearch = async () => {
    const q = query.trim();
    if (q.length === 0) {
      return;
    }
    setSearching(true);
    setNotice(null);
    try {
      const found = await searchSpotifyTracks(q);
      setResults(found);
      if (found.length === 0) {
        setNotice('Spotify has no track with that name.');
      }
    } catch (error) {
      setResults([]);
      setNotice(noticeFrom(error));
    } finally {
      setSearching(false);
    }
  };

  const addTrack = async (match: SpotifyTrackMatch) => {
    const existing = saved[sideId].find(item => item.uri === match.uri);
    if (existing) {
      chooseTrack(existing);
      return;
    }
    if (saved[sideId].length >= 4) {
      setNotice('This side already has four songs.');
      return;
    }
    const track: Track = {
      id: match.uri,
      uri: match.uri,
      title: match.title,
      artist: match.artist,
      durationMs: match.durationMs,
      by: you,
    };
    setSaved(current => ({
      ...current,
      [sideId]: [...current[sideId], track],
    }));
    liftArm();
    setActiveId(track.id);
    try {
      await saveSpotifyTrack(match.uri);
      setNotice(
        `${match.title} is in your Spotify library and on side ${sideId}.`,
      );
    } catch (error) {
      setNotice(noticeFrom(error));
    }
  };

  const openSpotify = async () => {
    try {
      setNotice(null);
      const url = await connectSpotify();
      await Linking.openURL(url);
    } catch (error) {
      setNotice(noticeFrom(error));
    }
  };

  return (
    <View style={{ gap: theme.spacing.lg }}>
      <AppText variant="body" color={theme.colors.textSecondary}>
        Search Spotify, add a song to this side, then drag the arm onto the
        record. Spotify plays that track.
      </AppText>
      {link?.connected ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {`Spotify · ${link.displayName ?? 'Connected'}`}
        </AppText>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void openSpotify();
          }}
          style={{
            minHeight: 44,
            borderRadius: theme.radius.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#1DB954',
          }}
        >
          <AppText variant="label" color="#FFFFFF">
            Connect Spotify
          </AppText>
        </Pressable>
      )}
      {notice ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {notice}
        </AppText>
      ) : null}
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        {(['A', 'B'] as const).map(id => {
          const selected = id === sideId;
          const look = SIDE_LOOK[id];
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => chooseSide(id)}
              style={{
                flex: 1,
                minHeight: 44,
                borderRadius: theme.radius.pill,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected
                  ? look.color
                  : theme.mode === 'dark'
                  ? '#1E1E24'
                  : '#FFFFFF',
                borderWidth: 1,
                borderColor: selected ? look.color : theme.colors.border,
              }}
            >
              <AppText
                variant="label"
                color={selected ? look.ink : theme.colors.text}
              >
                {`Side ${id}`}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={{ height: DISC + 20, alignItems: 'center' }}>
        <View style={{ width: DISC + 78, height: DISC + 12, marginTop: 4 }}>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 28,
              top: DISC - 2,
              width: DISC - 56,
              height: 16,
              borderRadius: 8,
              backgroundColor: 'rgba(28, 25, 23, 0.16)',
            }}
          />
          <Animated.View
            collapsable={false}
            style={[{ marginTop: 4, width: DISC, height: DISC }, turnStyle]}
          >
            <Animated.View style={spinStyle}>
              <DiscFace side={side} />
            </Animated.View>
          </Animated.View>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: PIVOT_X + 22,
              top: PIVOT_Y + 74,
              width: 14,
              height: 18,
              borderRadius: 4,
              backgroundColor: '#C4B8A8',
            }}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: PIVOT_X - 14,
              top: PIVOT_Y - 14,
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: '#E7E2DA',
              borderWidth: 2,
              borderColor: '#8A8178',
            }}
          />
          <Animated.View
            {...pan.panHandlers}
            collapsable={false}
            accessibilityRole="adjustable"
            accessibilityLabel="Tonearm"
            accessibilityHint={
              active ? 'Drag onto the record to start' : 'Pick a song first'
            }
            style={[
              {
                position: 'absolute',
                left: PIVOT_X - 22,
                top: PIVOT_Y,
                width: 44,
                height: ARM_H,
                alignItems: 'center',
                transformOrigin: '22px 0px',
              },
              armStyle,
            ]}
          >
            <View
              style={{
                width: 5,
                height: 78,
                borderRadius: 3,
                backgroundColor: '#D9D3CC',
              }}
            />
            <View
              style={{
                width: 18,
                height: 12,
                marginTop: -3,
                borderRadius: 3,
                backgroundColor: '#2A2420',
              }}
            />
            <View
              style={{
                width: 2,
                height: 7,
                marginTop: -1,
                borderRadius: 1,
                backgroundColor: '#E7E2DA',
              }}
            />
          </Animated.View>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: PIVOT_X - 6,
              top: PIVOT_Y - 6,
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: '#F7F3EE',
              borderWidth: 2,
              borderColor: '#8A8178',
            }}
          />
        </View>
      </View>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {spinning && playback
          ? `${playback.artist} · ${playback.title} · ${clock(positionMs)}`
          : playing && active
          ? 'Asking Spotify to play…'
          : active
          ? 'Drag the arm onto the vinyl'
          : `Side ${side.id} · ${side.title}`}
      </AppText>
      <AppInput
        label="Search Spotify"
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={() => {
          void runSearch();
        }}
      />
      <Pressable
        accessibilityRole="button"
        disabled={searching}
        onPress={() => {
          void runSearch();
        }}
        style={{
          minHeight: 44,
          borderRadius: theme.radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.text,
        }}
      >
        <AppText variant="label" color={theme.colors.background}>
          {searching ? 'Searching…' : 'Search'}
        </AppText>
      </Pressable>
      {results.map(match => (
        <View
          key={match.uri}
          style={{
            minHeight: 56,
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.md,
            padding: theme.spacing.md,
            borderRadius: theme.radius.lg,
            backgroundColor: theme.mode === 'dark' ? '#1E1E24' : '#FFFFFF',
          }}
        >
          <View style={{ flex: 1 }}>
            <AppText variant="label">{match.title}</AppText>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {match.artist}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void addTrack(match);
            }}
            style={{
              minHeight: 36,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: side.color,
            }}
          >
            <AppText variant="label" color={side.ink}>
              Add
            </AppText>
          </Pressable>
        </View>
      ))}
      {side.tracks.length === 0 ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {`Side ${side.id} is empty. Add a song from the search results.`}
        </AppText>
      ) : null}
      {side.tracks.map((track, index) => {
        const selected = track.id === activeId;
        return (
          <Pressable
            key={track.id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => chooseTrack(track)}
            style={{
              minHeight: 56,
              justifyContent: 'center',
              padding: theme.spacing.md,
              borderRadius: theme.radius.lg,
              backgroundColor: selected
                ? side.color
                : theme.mode === 'dark'
                ? '#1E1E24'
                : '#FFFFFF',
            }}
          >
            <AppText
              variant="label"
              color={selected ? side.ink : theme.colors.text}
            >
              {`${index + 1}.  ${track.title}`}
            </AppText>
            <AppText
              variant="caption"
              color={selected ? side.ink : theme.colors.textSecondary}
            >
              {`${track.artist} · ${track.by} added this`}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
