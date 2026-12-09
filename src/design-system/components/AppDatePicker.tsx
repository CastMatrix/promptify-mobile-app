import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Dimensions } from '../tokens/dimensions';
import { useTheme } from '../themes/ThemeContext';
import { AppCalendar } from './AppCalendar';
import { AppText } from './AppText';

interface AppDatePickerProps {
  label: string;
  value: Date;
  onChange: (value: Date) => void;
  markedDates?: readonly string[];
  minDate?: Date;
  maxDate?: Date;
}

export function AppDatePicker({
  label,
  value,
  onChange,
  markedDates,
  minDate,
  maxDate,
}: AppDatePickerProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const formatted = value.toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const choose = (date: Date) => {
    const next = new Date(value);
    if (Number.isNaN(next.getTime())) {
      onChange(date);
    } else {
      next.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
      onChange(next);
    }
    setOpen(false);
  };

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${formatted}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(current => !current)}
        style={{
          minHeight: Dimensions.inputHeight,
          borderWidth: 1,
          borderColor: open ? theme.colors.primary : theme.colors.border,
          borderRadius: theme.radius.md,
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.lg,
          backgroundColor: theme.colors.inputBackground,
        }}
      >
        <AppText>{formatted}</AppText>
      </Pressable>
      {open ? (
        <AppCalendar
          value={value}
          onChange={choose}
          markedDates={markedDates}
          minDate={minDate}
          maxDate={maxDate}
        />
      ) : null}
    </View>
  );
}
