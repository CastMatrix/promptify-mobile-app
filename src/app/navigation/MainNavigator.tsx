import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';

import { AppIcon, type IconName } from '../../design-system/components/AppIcon';
import { useChatSummary } from '../../features/chat/hooks/useChat';
import { ChatScreen } from '../../features/chat/screens/ChatScreen';
import { FloatingTabBar } from './FloatingTabBar';
import { PlayScreen } from '../../features/couple/screens/PlayScreen';
import { TodayScreen } from '../../features/couple/screens/TodayScreen';
import { VaultScreen } from '../../features/couple/screens/VaultScreen';
import { SettingsScreen } from '../../features/settings/screens/SettingsScreen';
import type { MainTabParamList } from './navigationTypes';

const Tab = createBottomTabNavigator<MainTabParamList>();

const ICONS: Record<keyof MainTabParamList, IconName> = {
  Today: 'today',
  Chat: 'chat',
  Vault: 'vault',
  Play: 'play',
  Settings: 'settings',
};

export function MainNavigator() {
  const { t } = useTranslation();
  const { data: summary } = useChatSummary();
  const unread = summary?.unreadCount ?? 0;
  return (
    <Tab.Navigator
      tabBar={props => <FloatingTabBar {...props} />}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarLabel: t(`tabs.${route.name.toLowerCase()}`),
        tabBarAllowFontScaling: false,
        tabBarBadge: route.name === 'Chat' && unread > 0 ? unread : undefined,
        // Chat reads full-screen: no bottom bar while inside it.
        tabBarStyle: route.name === 'Chat' ? { display: 'none' } : undefined,
        tabBarIcon: ({ color, focused }) => (
          <AppIcon
            name={ICONS[route.name]}
            color={color}
            size="lg"
            filled={focused}
          />
        ),
      })}
    >
      <Tab.Screen name="Today" component={TodayScreen} />
      <Tab.Screen name="Chat" component={ChatScreen} />
      <Tab.Screen name="Vault" component={VaultScreen} />
      <Tab.Screen name="Play" component={PlayScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}
