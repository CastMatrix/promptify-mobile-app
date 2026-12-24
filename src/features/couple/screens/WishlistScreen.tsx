import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';

import {
  AppButton,
  AppErrorState,
  AppSkeleton,
  AppText,
  Screen,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { QaBackdrop } from '../components/QaBackdrop';
import { AddDreamComposer } from '../components/wishlist/AddDreamComposer';
import { DreamCard } from '../components/wishlist/DreamCard';
import { DreamCategorySelector } from '../components/wishlist/DreamCategorySelector';
import { JourneyProgress } from '../components/wishlist/JourneyProgress';
import { MutualDreamCard } from '../components/wishlist/MutualDreamCard';
import { RandomDreamReveal } from '../components/wishlist/RandomDreamReveal';
import { WishlistFilterSheet } from '../components/wishlist/WishlistFilterSheet';
import { WishlistHeader } from '../components/wishlist/WishlistHeader';
import { wishlistErrorText } from '../components/wishlist/wishlistUi';
import {
  confirmWishMatch,
  dismissWishMatch,
  pickRandomWish,
} from '../api/wishlistApi';
import {
  filterWishes,
  sortWishes,
  type WishCategory,
  type WishFilter,
  type WishSort,
  type WishView,
  type WishlistView,
} from '../model/wishlist';
import {
  useWishlistSync,
  useWishlistView,
  writeWishlist,
} from '../hooks/useWishlist';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';

export function WishlistScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const { home } = usePartnerHome();
  const partnerName = home.data?.partnerName ?? t('wishlist.partnerFallback');

  useWishlistSync();
  const viewQuery = useWishlistView();
  const view = viewQuery.data;

  const [filter, setFilter] = useState<WishFilter>('all');
  const [sort, setSort] = useState<WishSort>('recent');
  const [category, setCategory] = useState<WishCategory | null>(null);
  const [adding, setAdding] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [pickLoading, setPickLoading] = useState(false);
  const [pickedWish, setPickedWish] = useState<WishView | null>(null);
  const [seenPicks, setSeenPicks] = useState<string[]>([]);

  const wishes = useMemo(() => {
    if (!view) {
      return [];
    }
    const next = sortWishes(filterWishes(view.wishes, filter), sort);
    return category ? next.filter(wish => wish.category === category) : next;
  }, [category, filter, sort, view]);

  const pendingMatch = view?.matches.find(match => match.status === 'pending');
  const boardEmpty = Boolean(view && view.wishes.length === 0);
  const filteredEmpty = Boolean(
    view && view.wishes.length > 0 && wishes.length === 0,
  );

  const saveBoard = (next: WishlistView) => {
    writeWishlist(queryClient, next);
  };

  const reroll = async () => {
    setPickLoading(true);
    try {
      const wish = await pickRandomWish(seenPicks);
      setPickedWish(wish);
      if (wish) {
        setSeenPicks(current => [...current, wish.id]);
      }
    } catch (error) {
      setPickedWish(null);
      toast.show(wishlistErrorText(error, t('wishlist.networkError')));
    } finally {
      setPickLoading(false);
    }
  };

  return (
    <Screen
      scroll={false}
      edges={['top', 'left', 'right']}
      backdrop={<QaBackdrop />}
    >
      <WishlistHeader
        eyebrow={t('wishlist.kicker')}
        title={t('wishlist.title')}
        subtitle={t('wishlist.subtitle')}
        onClose={() => navigation.goBack()}
      />
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={viewQuery.isRefetching}
            onRefresh={() => {
              void viewQuery.refetch();
            }}
          />
        }
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: theme.spacing.lg, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {home.data?.status !== 'linked' ? (
          <AppText color={theme.colors.textSecondary}>
            {t('wishlist.needPartner')}
          </AppText>
        ) : null}

        {viewQuery.isLoading ? (
          <View style={{ gap: theme.spacing.md }}>
            <AppSkeleton height={18} width="46%" />
            <AppSkeleton height={72} />
            <AppSkeleton height={180} />
          </View>
        ) : null}

        {viewQuery.isError ? (
          <AppErrorState
            title={t('wishlist.errorTitle')}
            message={wishlistErrorText(
              viewQuery.error,
              t('wishlist.networkError'),
            )}
            actionLabel={t('common.retry')}
            onAction={() => {
              void viewQuery.refetch();
            }}
          />
        ) : null}

        {view ? <JourneyProgress stats={view.statistics} /> : null}

        {pendingMatch && view ? (
          <MutualDreamCard
            match={pendingMatch}
            wishes={view.wishes}
            onConfirm={() => {
              void confirmWishMatch(pendingMatch.id)
                .then(saveBoard)
                .catch(error =>
                  toast.show(
                    wishlistErrorText(error, t('wishlist.networkError')),
                  ),
                );
            }}
            onDismiss={() => {
              void dismissWishMatch(pendingMatch.id)
                .then(saveBoard)
                .catch(error =>
                  toast.show(
                    wishlistErrorText(error, t('wishlist.networkError')),
                  ),
                );
            }}
          />
        ) : null}

        {view ? (
          <DreamCategorySelector
            stats={view.statistics}
            selected={category}
            onSelect={setCategory}
          />
        ) : null}

        <AppButton
          label={t('wishlist.addWish')}
          onPress={() => setAdding(true)}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('wishlist.spontaneousBody')}
          onPress={() => {
            setPicking(true);
            setSeenPicks([]);
            setPickedWish(null);
            void reroll();
          }}
          style={{
            paddingVertical: theme.spacing.md,
            gap: 2,
          }}
        >
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('wishlist.spontaneousTitle')}
          </AppText>
          <AppText variant="label" color={theme.colors.primary}>
            {t('wishlist.spontaneousBody')}
          </AppText>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('wishlist.filterSort')}
          onPress={() => setFiltersOpen(true)}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            minHeight: 44,
          }}
        >
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {`${t(`wishlist.filters.${filter}`)} · ${t(
              `wishlist.sorts.${sort}`,
            )}`}
          </AppText>
          <AppText variant="label" color={theme.colors.primary}>
            {t('wishlist.filterSort')}
          </AppText>
        </Pressable>

        {boardEmpty && !viewQuery.isLoading ? (
          <View
            style={{
              alignItems: 'center',
              paddingVertical: theme.spacing.xxl,
              gap: theme.spacing.md,
            }}
          >
            <AppText variant="title" align="center">
              {t('wishlist.emptyTitle')}
            </AppText>
            <AppText color={theme.colors.textSecondary} align="center">
              {t('wishlist.emptyBody')}
            </AppText>
            <AppButton
              label={t('wishlist.plantFirst')}
              fullWidth={false}
              onPress={() => setAdding(true)}
            />
          </View>
        ) : null}

        {filteredEmpty ? (
          <View
            style={{
              alignItems: 'center',
              paddingVertical: theme.spacing.xl,
              gap: theme.spacing.sm,
            }}
          >
            <AppText variant="title" align="center">
              {t('wishlist.emptyFilteredTitle')}
            </AppText>
            <AppText color={theme.colors.textSecondary} align="center">
              {t('wishlist.emptyFilteredBody')}
            </AppText>
          </View>
        ) : null}

        {wishes.map((wish, index) => (
          <DreamCard
            key={wish.id}
            wish={wish}
            partnerName={partnerName}
            index={index}
            onPress={() =>
              navigation.navigate('WishDetail', { wishId: wish.id })
            }
          />
        ))}
      </ScrollView>

      <AddDreamComposer
        visible={adding}
        onClose={() => setAdding(false)}
        onSaved={next => {
          saveBoard(next);
          setAdding(false);
        }}
      />

      <WishlistFilterSheet
        visible={filtersOpen}
        filter={filter}
        sort={sort}
        onClose={() => setFiltersOpen(false)}
        onFilter={setFilter}
        onSort={setSort}
      />

      <RandomDreamReveal
        visible={picking}
        wish={pickedWish}
        loading={pickLoading}
        onClose={() => setPicking(false)}
        onOpen={() => {
          if (!pickedWish) {
            return;
          }
          setPicking(false);
          navigation.navigate('WishDetail', { wishId: pickedWish.id });
        }}
        onReroll={() => {
          void reroll();
        }}
      />
    </Screen>
  );
}
