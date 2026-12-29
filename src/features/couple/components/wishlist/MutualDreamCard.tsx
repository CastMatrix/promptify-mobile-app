import { Image, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppButton, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import type { WishMatchView, WishView } from '../../model/wishlist';
import { HAND_BOLD } from '../moments/momentUi';
import { BeatingHeart } from '../moments/motion';
import { DreamCategoryArt } from './DreamCategoryArt';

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
        backgroundColor: theme.mode === 'dark' ? '#46262E' : '#FFE4EA',
        borderRadius: 28,
        padding: theme.spacing.xl,
        gap: theme.spacing.md,
        ...theme.shadows.sm,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <MatchWish wish={first} tilt={-6} />
        <View style={{ zIndex: 2, marginHorizontal: -14 }}>
          <BeatingHeart size={34} />
        </View>
        <MatchWish wish={second} tilt={6} />
      </View>
      <AppText variant="title" align="center">
        {t('wishlist.mutualTitle')}
      </AppText>
      <AppText color={theme.colors.textSecondary} align="center">
        {t('wishlist.mutualBody')}
      </AppText>
      <AppButton label={t('wishlist.confirmMatch')} onPress={onConfirm} />
      <AppButton
        label={t('wishlist.dismissMatch')}
        variant="ghost"
        onPress={onDismiss}
      />
    </View>
  );
}

function MatchWish({
  wish,
  tilt,
}: {
  wish: WishView | undefined;
  tilt: number;
}) {
  const theme = useTheme();
  if (!wish) {
    return null;
  }
  return (
    <View
      style={{
        width: 128,
        padding: 7,
        paddingBottom: 10,
        borderRadius: 6,
        backgroundColor: '#FFFDF8',
        transform: [{ rotate: `${tilt}deg` }],
        ...theme.shadows.md,
      }}
    >
      {wish.coverUrl ? (
        <Image
          source={{ uri: wish.coverUrl }}
          style={{ width: '100%', height: 92, borderRadius: 3 }}
        />
      ) : (
        <DreamCategoryArt category={wish.category} height={92} />
      )}
      <AppText
        align="center"
        color="#2C2420"
        numberOfLines={2}
        style={{
          fontFamily: HAND_BOLD,
          fontWeight: 'normal',
          fontSize: 20,
          lineHeight: 23,
          paddingTop: 6,
        }}
      >
        {wish.title}
      </AppText>
    </View>
  );
}
