import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { AppButton, AppText, Screen } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { KeepsakeFormat } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

const FORMATS: KeepsakeFormat[] = ['Hardcover 8x8', 'Softcover Mini'];
const COUNTS = [12, 24, 48];

export function KeepsakeBookScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const book = useCoupleStore(state => state.keepsakeBook);
  const setKeepsakeFormat = useCoupleStore(state => state.setKeepsakeFormat);
  const setKeepsakeCount = useCoupleStore(state => state.setKeepsakeCount);
  const reserveKeepsake = useCoupleStore(state => state.reserveKeepsake);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <AppText variant="headline">Keepsake book</AppText>
        <AppButton
          label="Close"
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>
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
          {book.format}
        </AppText>
        <AppText variant="display" color={theme.colors.onPrimary}>
          {book.editionTitle}
        </AppText>
        <AppText color={theme.colors.onPrimary}>
          {`${book.selectedCount} memories · ${book.totalPages} pages`}
        </AppText>
      </View>
      <AppText variant="label">Format</AppText>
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
            label={format}
            variant={book.format === format ? 'primary' : 'outline'}
            fullWidth={false}
            onPress={() => setKeepsakeFormat(format)}
          />
        ))}
      </View>
      <AppText variant="label">Pages from selected memories</AppText>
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
        {`Hardcover uses two pages per memory. Mini uses one. About ${book.totalPages} pages.`}
      </AppText>
      <View
        style={{
          gap: theme.spacing.xs,
          padding: theme.spacing.lg,
          borderRadius: theme.radius.xl,
          backgroundColor: theme.colors.surface,
        }}
      >
        <AppText variant="label">Ships to</AppText>
        <AppText variant="title">{book.recipientName}</AppText>
        <AppText>{book.citySummary}</AppText>
      </View>
      {book.orderSubmitted ? (
        <AppText variant="title">
          {`Reserved for ${book.recipientName} · ${book.citySummary}`}
        </AppText>
      ) : (
        <AppButton label="Preview Order & Reserve" onPress={reserveKeepsake} />
      )}
    </Screen>
  );
}
