import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppText } from '../../../design-system/components';
import { SNAP_PRESETS } from '../store/useCoupleStore';
import type { SnapPreset } from '../model/types';

export function SnapViewfinder({
  height,
  selected,
  onCapture,
}: {
  height: number;
  selected: SnapPreset | null;
  onCapture: (snap: SnapPreset) => void;
}) {
  const theme = useTheme();
  const [index, setIndex] = useState(0);
  const current = SNAP_PRESETS[index] ?? SNAP_PRESETS[0];

  if (!current) {
    return null;
  }

  return (
    <View
      style={{
        height,
        borderRadius: theme.radius.xl,
        overflow: 'hidden',
        backgroundColor: current.color,
        alignItems: 'center',
        justifyContent: 'flex-end',
        padding: theme.spacing.lg,
        gap: theme.spacing.md,
      }}
    >
      <AppText variant="title" align="center">
        {selected?.id === current.id ? 'Saved snap' : current.label}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          gap: theme.spacing.lg,
          alignItems: 'center',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous mock photo"
          onPress={() =>
            setIndex(value =>
              value === 0 ? SNAP_PRESETS.length - 1 : value - 1,
            )
          }
          style={roundButton(theme.colors.surface)}
        >
          <AppText>‹</AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Capture snap"
          onPress={() => onCapture(current)}
          style={{
            width: 68,
            height: 68,
            borderRadius: 34,
            borderWidth: 4,
            borderColor: theme.colors.surface,
            backgroundColor: theme.colors.primary,
          }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next mock photo"
          onPress={() => setIndex(value => (value + 1) % SNAP_PRESETS.length)}
          style={roundButton(theme.colors.surface)}
        >
          <AppText>›</AppText>
        </Pressable>
      </View>
    </View>
  );
}

function roundButton(backgroundColor: string) {
  return {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor,
  };
}
