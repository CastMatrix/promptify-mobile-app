import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import type { KeepsakeFormat } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

const FORMATS: KeepsakeFormat[] = ['Hardcover 8x8', 'Softcover Mini'];
const FORMAT_KEYS: Record<KeepsakeFormat, string> = {
  'Hardcover 8x8': 'keepsake.formats.hardcover',
  'Softcover Mini': 'keepsake.formats.softcover',
};
const COUNTS = [12, 24, 48];

export function KeepsakeBookScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const book = useCoupleStore(state => state.keepsakeBook);
  const setKeepsakeFormat = useCoupleStore(state => state.setKeepsakeFormat);
  const setKeepsakeCount = useCoupleStore(state => state.setKeepsakeCount);
  const reserveKeepsake = useCoupleStore(state => state.reserveKeepsake);

  return (
    <PlayFrame
      kicker={t('play.segments.gifts')}
      title={t('play.tiles.keepsakeBook.title')}
    >
      <View
        style={{
          minHeight: 220,
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.primary,
          padding: theme.spacing.xl,
          justifyContent: 'space-between',
          ...theme.shadows.md,
        }}
      >
        <AppText variant="label" color={theme.colors.onPrimary}>
          {t(FORMAT_KEYS[book.format], { defaultValue: book.format })}
        </AppText>
        <AppText variant="display" color={theme.colors.onPrimary}>
          {book.editionTitle}
        </AppText>
        <AppText color={theme.colors.onPrimary}>
          {t('keepsake.coverMeta', {
            count: book.selectedCount,
            pages: book.totalPages,
          })}
        </AppText>
      </View>
      <AppText variant="label">{t('keepsake.formatHeading')}</AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {FORMATS.map(format => (
          <AppButton
            key={format}
            label={t(FORMAT_KEYS[format], { defaultValue: format })}
            variant={book.format === format ? 'primary' : 'outline'}
            fullWidth={false}
            onPress={() => setKeepsakeFormat(format)}
          />
        ))}
      </View>
      <AppText variant="label">{t('keepsake.countsHeading')}</AppText>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        {COUNTS.map(count => (
          <AppButton
            key={count}
            label={String(count)}
            variant={book.selectedCount === count ? 'secondary' : 'outline'}
            fullWidth={false}
            onPress={() => setKeepsakeCount(count)}
          />
        ))}
      </View>
      <AppText color={theme.colors.textSecondary}>
        {t('keepsake.countsExplanation', { pages: book.totalPages })}
      </AppText>
      <SoftCard
        style={{
          backgroundColor: theme.mode === 'dark' ? '#3A2A24' : '#FFF4EA',
        }}
      >
        <AppText variant="label">{t('keepsake.shipsTo')}</AppText>
        <AppText variant="title">{book.recipientName}</AppText>
        <AppText>{book.citySummary}</AppText>
      </SoftCard>
      {book.orderSubmitted ? (
        <AppText variant="title">
          {t('keepsake.reservedLine', {
            name: book.recipientName,
            city: book.citySummary,
          })}
        </AppText>
      ) : (
        <AppButton
          label={t('keepsake.reserveButton')}
          onPress={reserveKeepsake}
        />
      )}
    </PlayFrame>
  );
}
