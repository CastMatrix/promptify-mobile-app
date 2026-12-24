import { Image, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import type { WishMatchView, WishView } from '../../model/wishlist';

export function MutualDreamCard({
  match,
  wishes,
  onConfirm,
  onDismiss,
}: {
  match: WishMatchView;
  wishes: WishView[];
  onConfirm: () => void;
  onDismiss: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const first = wishes.find(wish => wish.id === match.firstWishId);
  const second = wishes.find(wish => wish.id === match.secondWishId);

  return (
    <View
      style={{
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        gap: theme.spacing.md,
        ...theme.shadows.sm,
      }}
    >
      <AppText variant="title">{t('wishlist.mutualTitle')}</AppText>
      <AppText color={theme.colors.textSecondary}>
        {t('wishlist.mutualBody')}
      </AppText>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <MatchWish wish={first} />
        <MatchWish wish={second} />
      </View>
      <AppButton label={t('wishlist.confirmMatch')} onPress={onConfirm} />
      <AppButton
        label={t('wishlist.dismissMatch')}
        variant="ghost"
        onPress={onDismiss}
      />
    </View>
  );
}

function MatchWish({ wish }: { wish: WishView | undefined }) {
  const theme = useTheme();
  if (!wish) {
    return <View style={{ flex: 1 }} />;
  }
  return (
    <View style={{ flex: 1, gap: theme.spacing.xs }}>
      {wish.coverUrl ? (
        <Image
          source={{ uri: wish.coverUrl }}
          style={{
            width: '100%',
            height: 88,
            borderRadius: theme.radius.lg,
          }}
        />
      ) : (
        <View
          style={{
            height: 88,
            borderRadius: theme.radius.lg,
            backgroundColor: theme.colors.lavender,
          }}
        />
      )}
      <AppText variant="label" numberOfLines={2}>
        {wish.title}
      </AppText>
    </View>
  );
}
