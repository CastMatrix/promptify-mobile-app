import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { AppIcon, type IconName } from '../../design-system/components/AppIcon';
import { FontSize, FontWeight } from '../../design-system/tokens/typography';
import { useTheme } from '../../design-system/themes/ThemeContext';
import { PlayScreen } from '../../features/couple/screens/PlayScreen';
import { QuestionsScreen } from '../../features/couple/screens/QuestionsScreen';
import { TodayScreen } from '../../features/couple/screens/TodayScreen';
import { VaultScreen } from '../../features/couple/screens/VaultScreen';
import { SettingsScreen } from '../../features/settings/screens/SettingsScreen';
import type { MainTabParamList } from './navigationTypes';

const Tab = createBottomTabNavigator<MainTabParamList>();

const ICONS: Record<keyof MainTabParamList, IconName> = {
  Today: 'today',
  Questions: 'questions',
  Vault: 'vault',
  Play: 'play',
  Settings: 'settings',
};

export function MainNavigator() {
  const theme = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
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
      <Tab.Screen
        name="Questions"
        component={QuestionsScreen}
        options={{ tabBarLabel: 'Q&A' }}
      />
      <Tab.Screen name="Vault" component={VaultScreen} />
      <Tab.Screen name="Play" component={PlayScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}
