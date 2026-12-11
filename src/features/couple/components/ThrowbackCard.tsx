import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { ThrowbackBucket } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

const BUCKETS: { id: ThrowbackBucket; chip: string }[] = [
  { id: '1 Month Ago', chip: '1M' },
  { id: '6 Months Ago', chip: '6M' },
  { id: '1 Year Ago', chip: '1Y' },
];

const BUCKET_KEYS: Record<ThrowbackBucket, string> = {
  '1 Month Ago': 'throwback.buckets.oneMonth',
  '6 Months Ago': 'throwback.buckets.sixMonths',
  '1 Year Ago': 'throwback.buckets.oneYear',
};

export function ThrowbackCard() {
  const theme = useTheme();
  const { t } = useTranslation();
  const throwbacks = useCoupleStore(state => state.throwbacks);
  const pinnedId = useCoupleStore(state => state.pinnedThrowbackId);
  const pinThrowback = useCoupleStore(state => state.pinThrowback);
  const [bucket, setBucket] = useState<ThrowbackBucket>('1 Month Ago');
  const item =
    throwbacks.find(entry => entry.bucket === bucket) ?? throwbacks[0];

  if (!item) {
    return null;
  }

  const pinned = pinnedId === item.id;

  return (
    <View
      style={{
        gap: theme.spacing.md,
        backgroundColor: theme.mode === 'dark' ? '#1E2A3A' : '#F3F7FF',
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        ...theme.shadows.sm,
      }}
    >
      <AppText variant="label">{t('play.tiles.onThisDay.title')}</AppText>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        {BUCKETS.map(option => (
          <AppButton
            key={option.id}
            label={option.chip}
            variant={bucket === option.id ? 'primary' : 'outline'}
            fullWidth={false}
            onPress={() => setBucket(option.id)}
          />
        ))}
      </View>
      <View
        style={{
          minHeight: 96,
          borderRadius: theme.radius.lg,
          backgroundColor:
            item.kind === 'doodle'
              ? theme.colors.primary
              : theme.colors.lavender,
          justifyContent: 'flex-end',
          padding: theme.spacing.md,
        }}
      >
        <AppText variant="label" color={theme.colors.onPrimary}>
          {item.kind === 'doodle'
            ? t('throwback.kindDoodle')
            : t('throwback.kindSnap')}
        </AppText>
        <AppText variant="title" color={theme.colors.onPrimary}>
          {item.title}
        </AppText>
      </View>
      <AppText color={theme.colors.textSecondary}>
        {t('throwback.metaLine', {
          bucket: t(BUCKET_KEYS[item.bucket as ThrowbackBucket], {
            defaultValue: item.bucket,
          }),
          date: item.dateLabel,
        })}
      </AppText>
      <AppButton
        label={pinned ? t('throwback.pinnedButton') : t('throwback.pinButton')}
        variant={pinned ? 'secondary' : 'primary'}
        onPress={() => pinThrowback(item.id)}
      />
    </View>
  );
}
