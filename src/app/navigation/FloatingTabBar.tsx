import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

import { AppText } from '../../design-system/components';
import { useTheme } from '../../design-system/themes/ThemeContext';
import { FontWeight } from '../../design-system/tokens/typography';

/**
 * Floating bottom tab bar: a frosted pill that hovers above the content
 * with a soft shadow. Each tab stacks its icon above its label; the
 * active icon sits in a primary-tinted capsule. Honors the per-screen
 * `tabBarStyle: { display: 'none' }` option (used by the Snap chat).
 */
export function FloatingTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const focusedRoute = state.routes[state.index];
  const focusedStyle = (
    focusedRoute
      ? descriptors[focusedRoute.key]?.options.tabBarStyle
      : undefined
  ) as { display?: string } | undefined;
  if (focusedStyle?.display === 'none') {
    return null;
  }

  return (
    <View
      style={{
        marginHorizontal: theme.spacing.md,
        marginBottom: insets.bottom + theme.spacing.sm,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          height: 74,
          borderRadius: 37,
          paddingHorizontal: theme.spacing.xs,
          backgroundColor: `${theme.colors.surface}B3`,
          borderWidth: 1,
          borderColor: `${theme.colors.border}99`,
          shadowColor: '#000000',
          shadowOpacity: 0.14,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
          elevation: 10,
        }}
      >
        {state.routes.map((route, index) => {
          const options = descriptors[route.key]?.options;
          const isFocused = state.index === index;
          const label =
            typeof options?.tabBarLabel === 'string'
              ? options.tabBarLabel
              : route.name;
          const color = isFocused
            ? theme.colors.primary
            : theme.colors.textSecondary;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={label}
              onPress={onPress}
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  alignItems: 'center',
                  gap: theme.spacing.xs - 2,
                }}
              >
                <View
                  style={{
                    paddingHorizontal: theme.spacing.md,
                    paddingVertical: theme.spacing.xs,
                    borderRadius: theme.radius.pill,
                    backgroundColor: isFocused
                      ? `${theme.colors.primary}26`
                      : 'transparent',
                  }}
                >
                  {options?.tabBarIcon?.({
                    color,
                    focused: isFocused,
                    size: 24,
                  })}
                </View>
                <AppText
                  variant="caption"
                  color={color}
                  style={{ fontWeight: FontWeight.semibold }}
                >
                  {label}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
