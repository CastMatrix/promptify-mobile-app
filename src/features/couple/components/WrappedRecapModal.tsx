import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '../../../localization/formatting';

import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PlayFrame } from './PlayFrame';
import { useCoupleStore } from '../store/useCoupleStore';

export function WrappedRecapModal() {
  const theme = useTheme();
  const { t } = useTranslation();
  const wrapped = useCoupleStore(state => state.relationshipWrapped);
  const setWrappedPeriod = useCoupleStore(state => state.setWrappedPeriod);
  const [index, setIndex] = useState(0);
  const cards = [
    {
      kicker: t('wrapped.cardTopMood'),
      title: wrapped.topMood,
      body: t('wrapped.cardTopMoodBody', {
        count: formatNumber(wrapped.topMoodCount),
      }),
      swatch: theme.colors.secondary,
    },
    {
      kicker: t('wrapped.cardSignatureDoodle'),
      title: wrapped.topDoodleColor,
      body: t('wrapped.cardSignatureBody', {
        count: formatNumber(wrapped.totalDoodles),
      }),
      swatch: wrapped.topDoodleHex,
    },
    {
      kicker: t('wrapped.cardStreak'),
      title: t('wrapped.cardStreakTitle', {
        days: formatNumber(wrapped.longestStreakDays),
      }),
      body: t('wrapped.cardStreakBody', {
        title: wrapped.highlightMemoryTitle,
      }),
      swatch: theme.colors.lavender,
    },
  ];
  const card = cards[index] ?? cards[0];
  const summary = t('wrapped.shareSummary', {
    period: wrapped.periodLabel,
    mood: wrapped.topMood,
    moodCount: formatNumber(wrapped.topMoodCount),
    color: wrapped.topDoodleColor,
    doodleCount: formatNumber(wrapped.totalDoodles),
    streak: formatNumber(wrapped.longestStreakDays),
    highlight: wrapped.highlightMemoryTitle,
  });

  if (!card) {
    return null;
  }

  return (
    <PlayFrame kicker={t('play.segments.gifts')} title={wrapped.periodLabel}>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <AppButton
          label={t('wrapped.yearButton')}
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
          label={t('wrapped.monthButton')}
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
        accessibilityLabel={t('wrapped.cardA11y', { kicker: card.kicker })}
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
          {t('wrapped.counterLine', {
            current: formatNumber(index + 1),
            total: formatNumber(cards.length),
          })}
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
          label={t('wrapped.previousButton')}
          variant="outline"
          disabled={index === 0}
          onPress={() => setIndex(current => Math.max(0, current - 1))}
        />
        <AppButton
          label={t('wrapped.nextButton')}
          disabled={index === cards.length - 1}
          onPress={() =>
            setIndex(current => Math.min(cards.length - 1, current + 1))
          }
        />
      </View>
      <AppButton
        label={t('wrapped.shareButton')}
        variant="secondary"
        onPress={() => {
          void Share.share({ message: summary });
        }}
      />
    </PlayFrame>
  );
}
