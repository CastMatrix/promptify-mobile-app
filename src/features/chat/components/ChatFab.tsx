import { useSyncExternalStore } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  getCurrentRouteName,
  subscribeCurrentRoute,
} from '../../../app/navigation/currentRoute';
import { navigateFromRoot } from '../../../app/navigation/navigationRef';
import { AppText } from '../../../design-system/components';
import { AppIcon } from '../../../design-system/components/AppIcon';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { useChatSummary } from '../hooks/useChat';

/**
 * The WhatsApp-style floating chat button: always one tap away while
 * linked, hidden on the chat screen itself, with the unread count as a
 * badge. Mounted by the couple navigator above every tab.
 */
export function ChatFab() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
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

  if (!linked || routeName === 'Chat') {
    return null;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        unread > 0 ? `Chat, ${unread} unread messages` : 'Chat'
      }
      onPress={() => navigateFromRoot('Chat')}
      style={{
        position: 'absolute',
        right: theme.spacing.md,
        bottom: insets.bottom + 72,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 6,
        shadowColor: '#000000',
        shadowOpacity: 0.25,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 3 },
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
    </Pressable>
  );
}
