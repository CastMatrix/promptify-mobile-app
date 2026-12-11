import { View } from 'react-native';
import { useSyncExternalStore } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';

import { AppIcon, type IconName } from '../../design-system/components/AppIcon';
import { useTheme } from '../../design-system/themes/ThemeContext';
import { SkyBackdrop } from '../../features/couple/components/weather/SkyBackdrop';
import { WeatherEffects } from '../../features/couple/components/weather/WeatherEffects';
import { useActiveSky } from '../../features/couple/hooks/useActiveSky';
import { getCurrentRouteName, subscribeCurrentRoute } from './currentRoute';
import { FloatingTabBar } from './FloatingTabBar';
import { MixtapeScreen } from '../../features/couple/screens/MixtapeScreen';
import { PlayScreen } from '../../features/couple/screens/PlayScreen';
import { TodayScreen } from '../../features/couple/screens/TodayScreen';
import { VaultScreen } from '../../features/couple/screens/VaultScreen';
import { SettingsScreen } from '../../features/settings/screens/SettingsScreen';
import type { MainTabParamList } from './navigationTypes';

const Tab = createBottomTabNavigator<MainTabParamList>();

const ICONS: Record<keyof MainTabParamList, IconName> = {
  Today: 'today',
  Mixtape: 'mixtape',
  Vault: 'vault',
  Play: 'play',
  Settings: 'settings',
};

export function MainNavigator() {
  const theme = useTheme();
  const { t } = useTranslation();
  // Deepest focused route name from the container-tracked store
  // (set on ready + every state change), so the sky shows exactly
  // while the Today tab is frontmost — including at cold launch.
  const focusedRouteName = useSyncExternalStore(
    subscribeCurrentRoute,
    getCurrentRouteName,
  );
  // The sky lives outside the (clipped) tab screens so it can run
  // full-screen behind the floating tab bar.
  const { activeCondition, moonPhase } = useActiveSky();
  const showSky = focusedRouteName === 'Today';
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {showSky ? (
        <>
          <SkyBackdrop condition={activeCondition} moonPhase={moonPhase} />
          <WeatherEffects condition={activeCondition} />
        </>
      ) : null}
      <Tab.Navigator
        tabBar={props => <FloatingTabBar {...props} />}
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarLabel: t(`tabs.${route.name.toLowerCase()}`),
          tabBarAllowFontScaling: false,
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
        <Tab.Screen
          name="Today"
          component={TodayScreen}
          // Let the navigator-level sky show through instead of the
          // default opaque theme background painted by the tab Screen.
          options={{ sceneStyle: { backgroundColor: 'transparent' } }}
        />
        <Tab.Screen name="Mixtape" component={MixtapeScreen} />
        <Tab.Screen name="Vault" component={VaultScreen} />
        <Tab.Screen name="Play" component={PlayScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </View>
  );
}
