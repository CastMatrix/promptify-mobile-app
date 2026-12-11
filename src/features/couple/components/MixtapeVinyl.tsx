import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import {
  AppState,
  BackHandler,
  Image,
  Keyboard,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputInstance,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import i18n from '../../../localization/i18n';
import { toUserMessage } from '../../../core/errors/AppError';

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
import { AppText } from '../../../design-system/components';
import { useScreenOverlay } from '../../../design-system/components/Screen';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import { useCoupleStore } from '../store/useCoupleStore';
import {
  hapticChangeRecord,
  hapticFlipSide,
  hapticNeedleDrop,
  hapticPause,
  hapticTonearmPickup,
  hapticTonearmReached,
  hapticTonearmRest,
} from '../model/haptics';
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
  imageUrl: string | null;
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
    B: { title: 'Later', color: '#8E54F8', ink: '#FFF8F2' },
  };

const DISC = 208;
const CX = DISC / 2;
const PIVOT_X = DISC + 18;
const PIVOT_Y = 34;
const ARM_H = 118;
const ARM_TRAVEL = 110;
const ON_RECORD = 0.72;
const ARM_DROP = {
  duration: 380,
  dampingRatio: 1,
  overshootClamping: true,
} as const;
const ARM_REST = { duration: 480, dampingRatio: 0.8 } as const;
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
    return toUserMessage(error);
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return i18n.t('errors.spotifyUnavailable');
}

function DiscFace({ side, imageUrl }: { side: Side; imageUrl: string | null }) {
  const grooves = [0.9, 0.82, 0.74, 0.66, 0.58];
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
          width: 112,
          height: 112,
          borderRadius: 56,
          left: CX - 56,
          top: CX - 56,
          backgroundColor: side.color,
          borderWidth: 3,
          borderColor: '#F6E7C1',
          overflow: 'hidden',
        }}
      >
        {imageUrl ? (
          <Image
            accessible={false}
            source={{ uri: imageUrl }}
            style={{ width: 112, height: 112 }}
          />
        ) : null}
        <View
          style={{
            position: 'absolute',
            width: 8,
            height: 8,
            borderRadius: 4,
            left: 52,
            top: 52,
            backgroundColor: '#141210',
          }}
        />
      </View>
    </View>
  );
}

type SearchSheetSnapshot = {
  open: boolean;
  query: string;
  results: SpotifyTrackMatch[];
  searching: boolean;
  notice: string | null;
  keyboardHeight: number;
  sideColor: string;
  sideInk: string;
  onChangeQuery: (value: string) => void;
  onClose: () => void;
  onAdd: (match: SpotifyTrackMatch) => void;
};

function createSearchSheetStore() {
  let snapshot: SearchSheetSnapshot = {
    open: false,
    query: '',
    results: [],
    searching: false,
    notice: null,
    keyboardHeight: 0,
    sideColor: '#FF6B6B',
    sideInk: '#FFF8F2',
    onChangeQuery: () => undefined,
    onClose: () => undefined,
    onAdd: () => undefined,
  };
  const listeners = new Set<() => void>();
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    get() {
      return snapshot;
    },
    publish(next: SearchSheetSnapshot) {
      snapshot = next;
      listeners.forEach(listener => listener());
    },
  };
}

function SpotifySearchSheet({
  store,
  inputRef,
}: {
  store: ReturnType<typeof createSearchSheetStore>;
  inputRef: RefObject<TextInputInstance | null>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const sheet = useSyncExternalStore(store.subscribe, store.get, store.get);
  useEffect(() => {
    if (!sheet.open) {
      return;
    }
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    return () => clearTimeout(timer);
  }, [inputRef, sheet.open]);

  return (
    <View
      pointerEvents={sheet.open ? 'auto' : 'none'}
      accessibilityElementsHidden={!sheet.open}
      importantForAccessibility={sheet.open ? 'auto' : 'no-hide-descendants'}
      style={{ flex: 1, opacity: sheet.open ? 1 : 0 }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('spotifyVinyl.searchCloseA11y')}
        onPress={sheet.onClose}
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          backgroundColor: 'rgba(18, 18, 22, 0.46)',
        }}
      />
      <View
        pointerEvents="box-none"
        style={{
          paddingTop: insets.top + theme.spacing.sm,
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: insets.bottom,
        }}
      >
        <View
          collapsable={false}
          style={{
            minHeight: 48,
            borderRadius: theme.radius.pill,
            backgroundColor: theme.mode === 'dark' ? '#1E1E24' : '#FFFFFF',
            flexDirection: 'row',
            alignItems: 'center',
            paddingLeft: theme.spacing.lg,
          }}
        >
          {sheet.open ? (
            <TextInput
              ref={inputRef}
              autoFocus
              showSoftInputOnFocus
              value={sheet.query}
              onChangeText={sheet.onChangeQuery}
              placeholder={t('spotifyVinyl.searchPlaceholder')}
              placeholderTextColor={theme.colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              style={[
                theme.typography.body,
                {
                  flex: 1,
                  color: theme.colors.text,
                  minHeight: 48,
                  paddingVertical: theme.spacing.sm,
                },
              ]}
            />
          ) : (
            <View style={{ flex: 1, minHeight: 48 }} />
          )}
          <Pressable
            accessibilityRole="button"
            onPress={sheet.onClose}
            style={{
              minHeight: 48,
              justifyContent: 'center',
              paddingHorizontal: theme.spacing.lg,
            }}
          >
            <AppText variant="label">{t('common.cancel')}</AppText>
          </Pressable>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{
            marginTop: theme.spacing.md,
            maxHeight: Math.max(
              160,
              window.height -
                insets.top -
                insets.bottom -
                (Platform.OS === 'android' ? sheet.keyboardHeight : 0) -
                theme.spacing.xl * 4,
            ),
          }}
          contentContainerStyle={{ gap: theme.spacing.sm }}
        >
          {sheet.query.trim().length < 3 ? (
            <AppText variant="caption" color="#FFFFFF">
              {t('spotifyVinyl.typeAtLeast')}
            </AppText>
          ) : null}
          {sheet.searching ? (
            <AppText variant="caption" color="#FFFFFF">
              {t('spotifyVinyl.searching')}
            </AppText>
          ) : null}
          {!sheet.searching &&
          sheet.query.trim().length >= 3 &&
          sheet.results.length === 0 ? (
            <AppText variant="caption" color="#FFFFFF">
              {t('spotifyVinyl.noTrack')}
            </AppText>
          ) : null}
          {sheet.notice && sheet.open ? (
            <AppText variant="caption" color="#FFFFFF">
              {sheet.notice}
            </AppText>
          ) : null}
          {sheet.results.map(match => (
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
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: theme.radius.md,
                  overflow: 'hidden',
                  backgroundColor: sheet.sideColor,
                }}
              >
                {match.imageUrl ? (
                  <Image
                    accessible={false}
                    source={{ uri: match.imageUrl }}
                    style={{ width: 56, height: 56 }}
                  />
                ) : null}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="caption" color={theme.colors.textSecondary}>
                  {t('spotifyVinyl.nameLabel')}
                </AppText>
                <AppText variant="label" numberOfLines={1}>
                  {match.title}
                </AppText>
                <AppText variant="caption" color={theme.colors.textSecondary}>
                  {t('spotifyVinyl.durationLabel')}
                </AppText>
                <AppText variant="label">{clock(match.durationMs)}</AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  sheet.onAdd(match);
                }}
                style={{
                  minHeight: 36,
                  paddingHorizontal: theme.spacing.md,
                  borderRadius: theme.radius.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: sheet.sideColor,
                }}
              >
                <AppText variant="label" color={sheet.sideInk}>
                  {t('spotifyVinyl.addButton')}
                </AppText>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

export function MixtapeVinyl() {
  const theme = useTheme();
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const you = useCoupleStore(state => state.you);
  const [sideId, setSideId] = useState<SideId>('A');
  const [saved, setSaved] = useState<Record<SideId, Track[]>>({
    A: [],
    B: [],
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SpotifyTrackMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const searchGeneration = useRef(0);
  const searchInputRef = useRef<TextInputInstance>(null);
  const searchStore = useRef(createSearchSheetStore()).current;
  const addTrackRef = useRef<(match: SpotifyTrackMatch) => void>(
    () => undefined,
  );
  const setScreenOverlay = useScreenOverlay();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [link, setLink] = useState<SpotifyLink | null>(null);
  const [playback, setPlayback] = useState<SpotifyTrackMatch | null>(null);
  const [positionMs, setPositionMs] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const linkRef = useRef(link);
  const startedPlayback = useRef(false);
  // Which track this screen started with the tonearm, and through which
  // path. Player-state events and the Web API poll also report playback
  // from other devices; only events for this track may drive this disc.
  const startedUri = useRef<string | null>(null);
  const startedViaSdk = useRef(false);
  const startedAt = useRef(0);
  const pausedPolls = useRef(0);
  linkRef.current = link;
  const flipping = useRef(false);
  const placedRef = useRef(false);
  const dragStart = useSharedValue(0);
  const reachedRecord = useSharedValue(false);
  const spin = useSharedValue(0);
  const arm = useSharedValue(0);
  const turn = useSharedValue(1);

  const side = useMemo<Side>(
    () => ({
      id: sideId,
      ...SIDE_LOOK[sideId],
      tracks: saved[sideId],
    }),
    [saved, sideId],
  );
  const active = side.tracks.find(track => track.id === activeId) ?? null;
  const shownTrack = (spinning ? playback ?? active : active) ?? null;

  const applySide = useCallback((next: SideId) => {
    setSideId(next);
  }, []);
  const unlockFlip = useCallback(() => {
    flipping.current = false;
  }, []);
  const grabArm = useCallback((onRecord: boolean) => {
    placedRef.current = false;
    setPlaying(false);
    if (onRecord) {
      hapticPause();
    } else {
      hapticTonearmPickup();
    }
  }, []);
  const releaseArm = useCallback((placed: boolean, lifted: boolean) => {
    if (placed) {
      hapticNeedleDrop();
    } else if (lifted) {
      hapticTonearmRest();
    }
  }, []);
  const settleArm = useCallback((placed: boolean) => {
    placedRef.current = placed;
    setPlaying(placed);
  }, []);
  const liftArm = useCallback(() => {
    setPlaying(false);
    placedRef.current = false;
    cancelAnimation(arm);
    arm.value = withSpring(0, ARM_REST);
  }, [arm]);

  const armPan = usePanGesture({
    enabled: activeId !== null,
    minDistance: 2,
    hitSlop: { horizontal: 16, vertical: 8 },
    onActivate: () => {
      'worklet';
      cancelAnimation(arm);
      dragStart.value = arm.value;
      const onRecord = arm.value >= ON_RECORD;
      reachedRecord.value = onRecord;
      runOnJS(grabArm)(onRecord);
    },
    onUpdate: event => {
      'worklet';
      const raw = dragStart.value - event.translationX / ARM_TRAVEL;
      const eased = raw < 0 ? raw * 0.2 : raw > 1 ? 1 + (raw - 1) * 0.2 : raw;
      arm.value = Math.min(1.05, Math.max(-0.05, eased));
      if (arm.value >= ON_RECORD && !reachedRecord.value) {
        reachedRecord.value = true;
        runOnJS(hapticTonearmReached)();
      } else if (arm.value < 0.6 && reachedRecord.value) {
        reachedRecord.value = false;
      }
    },
    onDeactivate: event => {
      'worklet';
      const velocity = -event.velocityX / ARM_TRAVEL;
      const projected = arm.value + velocity * 0.12;
      const placed =
        arm.value >= ON_RECORD || (arm.value >= 0.45 && projected >= 0.9);
      runOnJS(releaseArm)(placed, arm.value > 0.05);
      arm.value = withSpring(
        placed ? 1 : 0,
        { ...(placed ? ARM_DROP : ARM_REST), velocity },
        finished => {
          if (finished) {
            runOnJS(settleArm)(placed);
          }
        },
      );
    },
  });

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
        // Once this screen has started a track, ignore events for any
        // other track: the SDK also reports playback on other devices,
        // and a paused foreign track used to stop this disc.
        if (startedPlayback.current && state.uri !== startedUri.current) {
          return;
        }
        setPlayback(current => ({
          uri: state.uri,
          title: state.title,
          artist: state.artist,
          durationMs: state.durationMs,
          imageUrl: current?.uri === state.uri ? current.imageUrl : null,
        }));
        setPositionMs(state.positionMs);
        if (startedPlayback.current) {
          // While Spotify loads a fresh track it briefly reports paused
          // at position 0. That buffering state is not a user pause.
          const buffering =
            state.paused &&
            state.positionMs === 0 &&
            Date.now() - startedAt.current < 2000;
          if (!buffering) {
            setSpinning(!state.paused);
          }
        }
      }),
    [],
  );

  useEffect(() => {
    if (!playing || !active) {
      setSpinning(false);
      if (startedPlayback.current) {
        startedPlayback.current = false;
        startedUri.current = null;
        pausedPolls.current = 0;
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
          // Singleton i18n (not the hook t) so this effect does not
          // re-run — and restart playback — when the language changes.
          throw new AppError('spotify_link', i18n.t('errors.spotifyLink'));
        }
        const source = await playSpotifyTrack(track.uri);
        if (cancel) {
          await pauseSpotifyTrack();
          return;
        }
        startedPlayback.current = true;
        startedUri.current = track.uri;
        startedViaSdk.current = source === 'sdk';
        startedAt.current = Date.now();
        pausedPolls.current = 0;
        setPlayback({
          uri: track.uri,
          title: track.title,
          artist: track.artist,
          durationMs: track.durationMs,
          imageUrl: track.imageUrl,
        });
        setPositionMs(0);
        setSpinning(true);
      } catch (error) {
        if (cancel) {
          return;
        }
        startedPlayback.current = false;
        startedUri.current = null;
        pausedPolls.current = 0;
        setNotice(noticeFrom(error));
        setSpinning(false);
        setPlaying(false);
        placedRef.current = false;
        arm.value = withSpring(0, ARM_REST);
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
          // Only the track this screen started may drive the disc. The Web
          // API also reports playback from other devices, and trusting its
          // isPlaying flag for a foreign paused track stopped the record a
          // couple of seconds in (at the first tick) while the song kept
          // playing on the phone.
          if (!now.track || now.track.uri !== startedUri.current) {
            return;
          }
          const track = now.track;
          setPositionMs(now.positionMs);
          setPlayback(current => ({
            ...track,
            imageUrl:
              track.imageUrl ??
              (current?.uri === track.uri ? current.imageUrl : null),
          }));
          if (startedViaSdk.current) {
            // Phone playback is reported by the SDK subscription, which
            // owns the spinning state; the poll only moves the position.
            return;
          }
          if (now.isPlaying) {
            pausedPolls.current = 0;
            setSpinning(true);
          } else {
            pausedPolls.current += 1;
            // A single paused reading can be a lagging device transfer;
            // require two in a row (about four seconds) before stopping.
            if (pausedPolls.current >= 2) {
              setSpinning(false);
            }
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
    hapticFlipSide();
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
    const selecting = activeId !== track.id;
    liftArm();
    setActiveId(current => (current === track.id ? null : track.id));
    if (selecting) {
      hapticChangeRecord();
    }
  };

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, event => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hide = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const closeSearch = useCallback(() => {
    searchGeneration.current += 1;
    setSearchOpen(false);
    setQuery('');
    setResults([]);
    setSearching(false);
    searchInputRef.current?.blur();
    Keyboard.dismiss();
  }, []);

  const openSearch = () => {
    setSearchOpen(true);
    searchInputRef.current?.focus();
  };

  useEffect(() => {
    setScreenOverlay(
      <SpotifySearchSheet store={searchStore} inputRef={searchInputRef} />,
    );
    return () => setScreenOverlay(null);
  }, [searchInputRef, searchStore, setScreenOverlay]);

  useEffect(() => {
    if (!searchOpen) {
      return;
    }
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        closeSearch();
        return true;
      },
    );
    return () => subscription.remove();
  }, [closeSearch, searchOpen]);

  useEffect(() => {
    if (!searchOpen) {
      return;
    }
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      setSearching(false);
      return;
    }
    const generation = searchGeneration.current + 1;
    searchGeneration.current = generation;
    const timer = setTimeout(() => {
      void (async () => {
        setSearching(true);
        setNotice(null);
        try {
          const found = await searchSpotifyTracks(q);
          if (searchGeneration.current !== generation) {
            return;
          }
          setResults(found);
        } catch (error) {
          if (searchGeneration.current !== generation) {
            return;
          }
          setResults([]);
          setNotice(noticeFrom(error));
        } finally {
          if (searchGeneration.current === generation) {
            setSearching(false);
          }
        }
      })();
    }, 400);
    return () => clearTimeout(timer);
  }, [query, searchOpen]);

  const addTrack = async (match: SpotifyTrackMatch) => {
    const existing = saved[sideId].find(item => item.uri === match.uri);
    if (existing) {
      chooseTrack(existing);
      closeSearch();
      return;
    }
    if (saved[sideId].length >= 4) {
      setNotice(t('spotifyVinyl.sideFullNotice'));
      return;
    }
    const track: Track = {
      id: match.uri,
      uri: match.uri,
      title: match.title,
      artist: match.artist,
      durationMs: match.durationMs,
      imageUrl: match.imageUrl,
      by: you,
    };
    setSaved(current => ({
      ...current,
      [sideId]: [...current[sideId], track],
    }));
    liftArm();
    setActiveId(track.id);
    hapticChangeRecord();
    closeSearch();
    try {
      await saveSpotifyTrack(match.uri);
      setNotice(
        t('spotifyVinyl.addedNotice', { title: match.title, side: sideId }),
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

  addTrackRef.current = match => {
    void addTrack(match);
  };

  useLayoutEffect(() => {
    searchStore.publish({
      open: searchOpen,
      query,
      results,
      searching,
      notice,
      keyboardHeight,
      sideColor: side.color,
      sideInk: side.ink,
      onChangeQuery: setQuery,
      onClose: closeSearch,
      onAdd: match => {
        addTrackRef.current(match);
      },
    });
  }, [
    closeSearch,
    keyboardHeight,
    notice,
    query,
    results,
    searchOpen,
    searchStore,
    searching,
    side.color,
    side.ink,
  ]);

  return (
    <View style={{ gap: theme.spacing.lg }}>
      <AppText variant="body" color={theme.colors.textSecondary}>
        {t('spotifyVinyl.intro')}
      </AppText>
      {link?.connected ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('spotifyVinyl.connectedLine', {
            name: link.displayName ?? t('spotifyVinyl.connectedWord'),
          })}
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
            {t('spotifyVinyl.connectButton')}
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
                {t('vinyl.sideLabel', { side: id })}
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
              <DiscFace side={side} imageUrl={shownTrack?.imageUrl ?? null} />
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
          <GestureDetector gesture={armPan}>
            <Animated.View
              collapsable={false}
              accessibilityRole="adjustable"
              accessibilityLabel={t('vinyl.tonearm')}
              accessibilityHint={
                active
                  ? t('spotifyVinyl.tonearmHintDrag')
                  : t('spotifyVinyl.tonearmHintPick')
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
          </GestureDetector>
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
          ? t('spotifyVinyl.askingPlay')
          : active
          ? t('spotifyVinyl.dragArmVinyl')
          : t('spotifyVinyl.sideCaption', {
              side: side.id,
              title:
                side.id === 'A'
                  ? t('spotifyVinyl.sideUs')
                  : t('spotifyVinyl.sideLater'),
            })}
      </AppText>
      {side.tracks.length === 0 ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('spotifyVinyl.emptySide', { side: side.id })}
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
              {`${track.artist} · ${t('spotifyVinyl.addedBy', {
                name: track.by,
              })}`}
            </AppText>
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('spotifyVinyl.searchButton')}
        onPress={openSearch}
        style={{
          minHeight: 48,
          borderRadius: theme.radius.pill,
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.lg,
          backgroundColor: theme.mode === 'dark' ? '#1E1E24' : '#FFFFFF',
          borderWidth: 1,
          borderColor: theme.colors.border,
        }}
      >
        <AppText variant="body" color={theme.colors.textSecondary}>
          {t('spotifyVinyl.searchButton')}
        </AppText>
      </Pressable>
    </View>
  );
}
