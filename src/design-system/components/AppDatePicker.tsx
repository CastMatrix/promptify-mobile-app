import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';

import { Dimensions } from '../tokens/dimensions';
import { useTheme } from '../themes/ThemeContext';
import { AppText } from './AppText';

interface AppDatePickerProps {
  label: string;
  value: Date;
  onChange: (value: Date) => void;
}

export function AppDatePicker({ label, value, onChange }: AppDatePickerProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const formatted = value.toLocaleDateString();

  const handleChange = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') {
      setOpen(false);
    }
    if (event.type === 'set' && date) {
      onChange(date);
    }
  };

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${formatted}`}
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
        <AppText>{formatted}</AppText>
      </Pressable>
      {open ? (
        <DateTimePicker
          value={value}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
        />
      ) : null}
    </View>
  );
}
