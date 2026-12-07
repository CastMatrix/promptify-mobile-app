import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { AppIcon, type IconName } from '../../design-system/components/AppIcon';
import { useTheme } from '../../design-system/themes/ThemeContext';
import { QuestionsScreen } from '../../features/couple/screens/QuestionsScreen';
import { TodayScreen } from '../../features/couple/screens/TodayScreen';
import { VaultScreen } from '../../features/couple/screens/VaultScreen';
import type { MainTabParamList } from './navigationTypes';

const Tab = createBottomTabNavigator<MainTabParamList>();

const ICONS: Record<keyof MainTabParamList, IconName> = {
  Today: 'today',
  Questions: 'questions',
  Vault: 'vault',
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
        tabBarIcon: ({ color }) => (
          <AppIcon name={ICONS[route.name]} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Today" component={TodayScreen} />
      <Tab.Screen name="Questions" component={QuestionsScreen} />
      <Tab.Screen name="Vault" component={VaultScreen} />
    </Tab.Navigator>
  );
}
