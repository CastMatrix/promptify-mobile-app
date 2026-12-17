import { Pressable, View } from 'react-native';

import { Dimensions } from '../tokens/dimensions';
import { useTheme } from '../themes/ThemeContext';
import { AppText } from './AppText';

export interface RadioOption<T extends string> {
  label: string;
  value: T;
}

interface AppRadioGroupProps<T extends string> {
  label?: string;
  options: ReadonlyArray<RadioOption<T>>;
  value: T;
  onChange: (value: T) => void;
}

export function AppRadioGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: AppRadioGroupProps<T>) {
  const theme = useTheme();

  return (
    <View accessibilityRole="radiogroup" style={{ gap: theme.spacing.sm }}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={{
              minHeight: Dimensions.touchTarget,
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.md,
            }}
          >
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: theme.radius.pill,
                borderWidth: 1.5,
                borderColor: selected
                  ? theme.colors.primary
                  : theme.colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {selected ? (
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: theme.radius.pill,
                    backgroundColor: theme.colors.primary,
                  }}
                />
              ) : null}
            </View>
            <AppText variant="body">{option.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
