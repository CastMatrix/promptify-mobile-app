import { Pressable, ScrollView, View } from 'react-native';

import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppText } from '../../../design-system/components';
import type { MoodChip } from '../model/types';

export function MoodSelector({
  options,
  value,
  onChange,
}: {
  options: MoodChip[];
  value: MoodChip;
  onChange: (mood: MoodChip) => void;
}) {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: theme.spacing.sm }}
    >
      {options.map(option => {
        const selected =
          option.emoji === value.emoji && option.label === value.label;
        return (
          <Pressable
            key={option.label}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${option.emoji} ${option.label}`}
            onPress={() => onChange(option)}
            style={{
              minHeight: Dimensions.touchTarget,
              justifyContent: 'center',
              paddingHorizontal: theme.spacing.lg,
              borderRadius: theme.radius.pill,
              backgroundColor: selected
                ? theme.colors.secondary
                : 'rgba(255,255,255,0.45)',
              borderWidth: 1,
              borderColor: selected
                ? theme.colors.secondary
                : theme.colors.border,
            }}
          >
            <AppText
              color={selected ? theme.colors.onSecondary : theme.colors.text}
            >
              {`${option.emoji} ${option.label}`}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function ModeSwitcher({
  mode,
  onChange,
}: {
  mode: 'draw' | 'snap' | 'mood';
  onChange: (mode: 'draw' | 'snap' | 'mood') => void;
}) {
  const theme = useTheme();
  const options = [
    { id: 'draw' as const, label: '🎨 Draw' },
    { id: 'snap' as const, label: '📷 Snap' },
    { id: 'mood' as const, label: '😊 Set Mood' },
  ];
  return (
    <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
      {options.map(option => {
        const selected = option.id === mode;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.id)}
            style={{
              flex: 1,
              minHeight: Dimensions.touchTarget,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: theme.radius.pill,
              backgroundColor: selected
                ? theme.colors.lavender
                : 'rgba(255,255,255,0.45)',
              borderWidth: 1,
              borderColor: selected
                ? theme.colors.lavender
                : 'rgba(255,255,255,0.55)',
              paddingHorizontal: theme.spacing.sm,
            }}
          >
            <AppText
              variant="label"
              align="center"
              color={selected ? '#2C2420' : theme.colors.text}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
