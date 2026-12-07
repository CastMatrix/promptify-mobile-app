import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { AppButton, AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useCoupleStore } from '../store/useCoupleStore';

export function WrappedRecapModal() {
  const theme = useTheme();
  const navigation = useNavigation();
  const wrapped = useCoupleStore(state => state.relationshipWrapped);
  const setWrappedPeriod = useCoupleStore(state => state.setWrappedPeriod);
  const [index, setIndex] = useState(0);
  const cards = [
    {
      kicker: 'Top mood',
      title: wrapped.topMood,
      body: `${wrapped.topMoodCount} check-ins carried this rhythm.`,
      swatch: theme.colors.secondary,
    },
    {
      kicker: 'Signature doodle',
      title: wrapped.topDoodleColor,
      body: `${wrapped.totalDoodles} drawings, most of them in this color.`,
      swatch: wrapped.topDoodleHex,
    },
    {
      kicker: 'Longest streak',
      title: `${wrapped.longestStreakDays} days`,
      body: `Top shared memory: ${wrapped.highlightMemoryTitle}.`,
      swatch: theme.colors.lavender,
    },
  ];
  const card = cards[index] ?? cards[0];
  const summary = `${wrapped.periodLabel}: ${wrapped.topMood} (${wrapped.topMoodCount}), ${wrapped.topDoodleColor} doodles (${wrapped.totalDoodles}), ${wrapped.longestStreakDays}-day streak, ${wrapped.highlightMemoryTitle}.`;

  if (!card) {
    return null;
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <AppText variant="headline">{wrapped.periodLabel}</AppText>
        <AppButton
          label="Close"
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <AppButton
          label="2026 Wrapped"
          variant={
            wrapped.periodLabel === '2026 Wrapped' ? 'primary' : 'outline'
          }
          fullWidth={false}
          onPress={() => {
            setWrappedPeriod('year');
            setIndex(0);
          }}
        />
        <AppButton
          label="Monthly Recap"
          variant={
            wrapped.periodLabel === 'December Recap' ? 'primary' : 'outline'
          }
          fullWidth={false}
          onPress={() => {
            setWrappedPeriod('month');
            setIndex(0);
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: theme.spacing.xs }}>
        {cards.map((item, cardIndex) => (
          <View
            key={item.kicker}
            style={{
              flex: 1,
              height: 4,
              borderRadius: theme.radius.pill,
              backgroundColor:
                cardIndex <= index ? theme.colors.primary : theme.colors.border,
            }}
          />
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${card.kicker}. Tap the right side for next, left for previous.`}
        onPress={event => {
          const next = event.nativeEvent.locationX > 140;
          setIndex(current => {
            if (next) {
              return Math.min(cards.length - 1, current + 1);
            }
            return Math.max(0, current - 1);
          });
        }}
        style={{
          minHeight: 280,
          borderRadius: theme.radius.xl,
          backgroundColor: card.swatch,
          padding: theme.spacing.xl,
          justifyContent: 'flex-end',
          gap: theme.spacing.sm,
        }}
      >
        <AppText variant="label" color={theme.colors.onSecondary}>
          {`${index + 1} of ${cards.length}`}
        </AppText>
        <AppText variant="label" color={theme.colors.onSecondary}>
          {card.kicker}
        </AppText>
        <AppText variant="display" color={theme.colors.onSecondary}>
          {card.title}
        </AppText>
        <AppText color={theme.colors.onSecondary}>{card.body}</AppText>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <AppButton
          label="Previous"
          variant="outline"
          disabled={index === 0}
          onPress={() => setIndex(current => Math.max(0, current - 1))}
        />
        <AppButton
          label="Next"
          disabled={index === cards.length - 1}
          onPress={() =>
            setIndex(current => Math.min(cards.length - 1, current + 1))
          }
        />
      </View>
      <AppButton
        label="Share summary"
        variant="secondary"
        onPress={() => {
          void Share.share({ message: summary });
        }}
      />
    </Screen>
  );
}
