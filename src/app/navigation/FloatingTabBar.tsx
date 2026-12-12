import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

import { AppText } from '../../design-system/components';
import { useTheme } from '../../design-system/themes/ThemeContext';
import { FontWeight } from '../../design-system/tokens/typography';

/**
 * Floating bottom tab bar: a solid pill overlaid on the screen so
 * content scrolls behind it (tab screens pad their scroll bottoms;
 * touches pass through around the pill). Each tab stacks its icon
 * above its label; the active icon sits in a primary-tinted capsule.
 * Honors the per-screen `tabBarStyle: { display: 'none' }` option.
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
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: theme.spacing.md,
        right: theme.spacing.md,
        bottom: insets.bottom + theme.spacing.sm,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          height: 74,
          borderRadius: 37,
          paddingHorizontal: theme.spacing.xs,
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.border,
          shadowColor: '#000000',
          shadowOpacity: 0.14,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
          overflow: 'hidden',
        }}
      >
        {state.routes.map((route, index) => {
          const options = descriptors[route.key]?.options;
          const isFocused = state.index === index;
          const label =
            typeof options?.tabBarLabel === 'string'
              ? options.tabBarLabel
              : route.name;
          const badge = options?.tabBarBadge;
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
                  maxWidth: '100%',
                  gap: theme.spacing.xs - 2,
                }}
              >
                <View
                  style={{
                    height: 36,
                    paddingHorizontal: theme.spacing.md,
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderRadius: 18,
                    overflow: 'hidden',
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
                  {badge != null && !isFocused ? (
                    <View
                      style={{
                        position: 'absolute',
                        top: -5,
                        right: -8,
                        minWidth: 18,
                        height: 18,
                        borderRadius: 9,
                        paddingHorizontal: 5,
                        backgroundColor: theme.colors.error,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <AppText
                        variant="caption"
                        color="#FFFFFF"
                        style={{ fontSize: 10, lineHeight: 12 }}
                      >
                        {typeof badge === 'number' && badge > 99
                          ? '99+'
                          : badge}
                      </AppText>
                    </View>
                  ) : null}
                </View>
                <AppText
                  variant="caption"
                  color={color}
                  align="center"
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={{ fontWeight: FontWeight.bold }}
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
