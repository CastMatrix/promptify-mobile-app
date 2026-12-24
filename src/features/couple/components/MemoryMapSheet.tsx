import { useMemo, useRef, type ReactNode } from 'react';
import { PanResponder, View } from 'react-native';

import { useTheme } from '../../../design-system/themes/ThemeContext';

export function MemoryMapSheet({
  expanded,
  onExpanded,
  children,
}: {
  expanded: boolean;
  onExpanded: (next: boolean) => void;
  children: ReactNode;
}) {
  const theme = useTheme();
  const start = useRef(0);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 4,
        onPanResponderGrant: () => {
          start.current = 0;
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy < -24) {
            onExpanded(true);
          } else if (gesture.dy > 24) {
            onExpanded(false);
          }
        },
      }),
    [onExpanded],
  );

  return (
    <View
      style={{
        maxHeight: expanded ? 420 : 196,
        gap: theme.spacing.sm,
        padding: theme.spacing.md,
        borderRadius: theme.radius.xl,
        backgroundColor: theme.colors.surface,
        ...theme.shadows.sm,
      }}
    >
      <View
        {...pan.panHandlers}
        style={{ alignItems: 'center', paddingVertical: 4 }}
      >
        <View
          style={{
            width: 42,
            height: 4,
            borderRadius: 2,
            backgroundColor: theme.colors.border,
          }}
        />
      </View>
      {children}
    </View>
  );
}
