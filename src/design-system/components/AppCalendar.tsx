import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useTheme } from '../themes/ThemeContext';
import {
  buildMonth,
  dateKey,
  dayDisabled,
  monthOf,
  sameDay,
  shiftMonth,
  type CalendarMonth,
} from './calendarMath';
import { AppText } from './AppText';

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6].map(offset =>
  new Date(2023, 0, 1 + offset).toLocaleDateString(undefined, {
    weekday: 'narrow',
  }),
);

export interface AppCalendarProps {
  value: Date;
  onChange: (value: Date) => void;
  markedDates?: readonly string[];
  minDate?: Date;
  maxDate?: Date;
}

export function AppCalendar({
  value,
  onChange,
  markedDates,
  minDate,
  maxDate,
}: AppCalendarProps) {
  const theme = useTheme();
  const stamp = value.getTime();
  const [cursor, setCursor] = useState<CalendarMonth>(() => monthOf(value));

  useEffect(() => {
    setCursor(monthOf(new Date(stamp)));
  }, [stamp]);

  const cells = buildMonth(cursor.year, cursor.month);
  const marks = new Set(markedDates ?? []);
  const title = new Date(cursor.year, cursor.month, 1).toLocaleDateString(
    undefined,
    { month: 'long', year: 'numeric' },
  );

  const move = (delta: number) => {
    setCursor(current => shiftMonth(current, delta));
  };

  return (
    <View
      style={{
        gap: theme.spacing.sm,
        padding: theme.spacing.md,
        borderRadius: theme.radius.xl,
        backgroundColor: theme.colors.surface,
        ...theme.shadows.sm,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <MonthButton label="Previous month" onPress={() => move(-1)}>
          ‹
        </MonthButton>
        <AppText variant="label">{title}</AppText>
        <MonthButton label="Next month" onPress={() => move(1)}>
          ›
        </MonthButton>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {WEEKDAYS.map((weekday, index) => (
          <View key={`${weekday}-${index}`} style={{ flex: 1 }}>
            <AppText
              variant="caption"
              align="center"
              color={theme.colors.textSecondary}
            >
              {weekday}
            </AppText>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map(cell => {
          const selected = sameDay(cell.date, value);
          const disabled = dayDisabled(cell.date, minDate, maxDate);
          const marked = marks.has(dateKey(cell.date));
          const label = cell.date.toLocaleDateString(undefined, {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          });
          return (
            <Pressable
              key={dateKey(cell.date)}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(cell.date)}
              style={{
                width: '14.285%',
                minHeight: 40,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: theme.radius.pill,
                backgroundColor: selected
                  ? theme.colors.primary
                  : 'transparent',
              }}
            >
              <AppText
                variant="label"
                color={
                  selected
                    ? theme.colors.onPrimary
                    : disabled || !cell.inMonth
                    ? theme.colors.textSecondary
                    : theme.colors.text
                }
              >
                {String(cell.date.getDate())}
              </AppText>
              {marked ? (
                <View
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: selected
                      ? theme.colors.onPrimary
                      : theme.colors.primary,
                  }}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function MonthButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: string;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        minWidth: 44,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppText variant="title" color={theme.colors.primary}>
        {children}
      </AppText>
    </Pressable>
  );
}
