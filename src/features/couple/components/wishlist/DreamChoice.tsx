import { Pressable, View } from 'react-native';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';

export function DreamChoice<T extends string>({
  options,
  value,
  labelFor,
  hintFor,
  onChange,
}: {
  options: readonly T[];
  value: T;
  labelFor: (option: T) => string;
  hintFor?: (option: T) => string;
  onChange: (option: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.spacing.sm }}>
      {options.map(option => {
        const selected = value === option;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option)}
            style={{
              borderRadius: theme.radius.lg,
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.md,
              backgroundColor: selected
                ? theme.mode === 'dark'
                  ? '#3A2A55'
                  : '#EDE4FC'
                : theme.colors.surface,
              borderWidth: 1,
              borderColor: selected
                ? theme.colors.primary
                : theme.colors.border,
              gap: 2,
            }}
          >
            <AppText variant={selected ? 'bodyStrong' : 'body'}>
              {labelFor(option)}
            </AppText>
            {hintFor ? (
              <AppText variant="caption" color={theme.colors.textSecondary}>
                {hintFor(option)}
              </AppText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
