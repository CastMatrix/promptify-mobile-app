import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';

import { AppIcon, type IconName } from '../../design-system/components/AppIcon';
import { FontSize, FontWeight } from '../../design-system/tokens/typography';
import { useTheme } from '../../design-system/themes/ThemeContext';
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
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarLabel: t(`tabs.${route.name.toLowerCase()}`),
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
        },
        tabBarLabelStyle: {
          fontSize: FontSize.caption,
          fontWeight: FontWeight.semibold,
        },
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
      <Tab.Screen name="Today" component={TodayScreen} />
      <Tab.Screen name="Mixtape" component={MixtapeScreen} />
      <Tab.Screen name="Vault" component={VaultScreen} />
      <Tab.Screen name="Play" component={PlayScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}
