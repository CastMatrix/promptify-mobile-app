import { useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';

import { Dimensions } from '../tokens/dimensions';
import { useTheme } from '../themes/ThemeContext';
import { AppText } from './AppText';

export interface DropdownOption<T extends string> {
  label: string;
  value: T;
}

interface AppDropdownProps<T extends string> {
  label: string;
  options: ReadonlyArray<DropdownOption<T>>;
  value?: T;
  onChange: (value: T) => void;
  placeholder?: string;
}

export function AppDropdown<T extends string>({
  label,
  options,
  value,
  onChange,
  placeholder = 'Select',
}: AppDropdownProps<T>) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find(option => option.value === value);

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={{
          minHeight: Dimensions.inputHeight,
          borderWidth: 1,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.lg,
          backgroundColor: theme.colors.inputBackground,
        }}
      >
        <AppText
          color={selected ? theme.colors.text : theme.colors.textSecondary}
        >
          {selected?.label ?? placeholder}
        </AppText>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: theme.colors.overlay,
            justifyContent: 'center',
            padding: theme.spacing.xl,
          }}
          onPress={() => setOpen(false)}
        >
          <View
            style={{
              backgroundColor: theme.colors.background,
              borderRadius: theme.radius.lg,
              maxHeight: '70%',
            }}
          >
            <FlatList
              data={options}
              keyExtractor={item => item.value}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                  style={{
                    minHeight: Dimensions.touchTarget,
                    justifyContent: 'center',
                    paddingHorizontal: theme.spacing.lg,
                  }}
                >
                  <AppText>{item.label}</AppText>
                </Pressable>
              )}
            />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
