import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import {
  Animated,
  PanResponder,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import {
  getCurrentRouteName,
  subscribeCurrentRoute,
} from '../../../app/navigation/currentRoute';
import { navigateFromRoot } from '../../../app/navigation/navigationRef';
import { localStorage } from '../../../core/storage/localStorage';
import { StorageKeys } from '../../../core/storage/storageKeys';
import { AppText } from '../../../design-system/components';
import { AppIcon } from '../../../design-system/components/AppIcon';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { useChatSummary } from '../hooks/useChat';
import {
  FAB_SIZE,
  FAB_TAP_SLOP,
  clampFabPosition,
  defaultFabPosition,
  fabBounds,
  parseFabPosition,
  type FabBounds,
  type FabPoint,
  type FabWindow,
} from '../model/fabPosition';

/**
 * The WhatsApp-style floating chat button: always one tap away while
 * linked, hidden on the chat screen itself, with the unread count as a
 * badge. Mounted by the couple navigator above every tab.
 *
 * The user can drag it anywhere on the screen. A press with almost no
 * movement still opens chat; a real drag parks the button where it was
 * dropped (clamped to the screen) and that spot is remembered.
 */
export function ChatFab() {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // This button lives outside the stack navigator, so the current
  // route comes from the container-level store, not navigation hooks.
  const routeName = useSyncExternalStore(
    subscribeCurrentRoute,
    getCurrentRouteName,
    getCurrentRouteName,
  );
  const { home } = usePartnerHome();
  const linked = home.data?.status === 'linked';
  const { data: summary } = useChatSummary();
  const unread = summary?.unreadCount ?? 0;

  const window = useMemo<FabWindow>(
    () => ({
      width,
      height,
      topInset: insets.top,
      bottomInset: insets.bottom,
      margin: theme.spacing.sm,
    }),
    [width, height, insets.top, insets.bottom, theme.spacing.sm],
  );
  const bounds = useMemo(() => fabBounds(window), [window]);

  const panRef = useRef<Animated.ValueXY | null>(null);
  const positionRef = useRef<FabPoint | null>(null);
  const dragStartRef = useRef<FabPoint | null>(null);
  const boundsRef = useRef<FabBounds>(bounds);
  boundsRef.current = bounds;

  if (panRef.current === null) {
    const saved = parseFabPosition(
      localStorage.getString(StorageKeys.chatFabPosition),
    );
    const initial = clampFabPosition(
      saved ?? defaultFabPosition(window),
      bounds,
    );
    positionRef.current = initial;
    panRef.current = new Animated.ValueXY(initial);
  }
  const pan = panRef.current;

  // Rotation or a new safe area must never strand the button off screen.
  useEffect(() => {
    if (!positionRef.current) {
      return;
    }
    const clamped = clampFabPosition(positionRef.current, bounds);
    positionRef.current = clamped;
    pan.setValue(clamped);
  }, [bounds, pan]);

  const panResponderRef = useRef<PanResponderInstance | null>(null);
  if (panResponderRef.current === null) {
    panResponderRef.current = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        dragStartRef.current = positionRef.current
          ? { ...positionRef.current }
          : null;
      },
      onPanResponderMove: (_event, gesture) => {
        const start = dragStartRef.current;
        if (!start) {
          return;
        }
        const next = clampFabPosition(
          { x: start.x + gesture.dx, y: start.y + gesture.dy },
          boundsRef.current,
        );
        positionRef.current = next;
        panRef.current?.setValue(next);
      },
      onPanResponderRelease: (_event, gesture) => {
        const start = dragStartRef.current;
        dragStartRef.current = null;
        if (Math.hypot(gesture.dx, gesture.dy) < FAB_TAP_SLOP) {
          // A tap: undo any jitter and open chat.
          if (start) {
            positionRef.current = start;
            panRef.current?.setValue(start);
          }
          navigateFromRoot('Chat');
          return;
        }
        persistPosition(positionRef.current);
      },
      onPanResponderTerminate: () => {
        dragStartRef.current = null;
        persistPosition(positionRef.current);
      },
    });
  }

  if (!linked || routeName === 'Chat') {
    return null;
  }

  return (
    <Animated.View
      accessibilityRole="button"
      accessibilityLabel={
        unread > 0
          ? t('chat.unreadLabel', { count: unread })
          : t('chat.fabLabel')
      }
      accessibilityHint={t('chat.fabHint')}
      {...panResponderRef.current.panHandlers}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: FAB_SIZE / 2,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 6,
        shadowColor: '#000000',
        shadowOpacity: 0.25,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 3 },
        transform: [{ translateX: pan.x }, { translateY: pan.y }],
      }}
    >
      <AppIcon name="chat" color={theme.colors.onPrimary} size="lg" filled />
      {unread > 0 ? (
        <View
          style={{
            position: 'absolute',
            top: -4,
            right: -4,
            minWidth: 22,
            height: 22,
            borderRadius: 11,
            paddingHorizontal: 6,
            backgroundColor: theme.colors.error,
            borderWidth: 2,
            borderColor: theme.colors.background,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText variant="caption" color="#FFFFFF">
            {unread > 99 ? '99+' : unread}
          </AppText>
        </View>
      ) : null}
    </Animated.View>
  );
}

type PanResponderInstance = ReturnType<typeof PanResponder.create>;

function persistPosition(position: FabPoint | null): void {
  if (!position) {
    return;
  }
  localStorage.setString(StorageKeys.chatFabPosition, JSON.stringify(position));
}
