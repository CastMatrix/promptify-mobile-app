import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StatusBar, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';

import {
  AppErrorState,
  AppIcon,
  AppSkeleton,
  AppText,
  Screen,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { CouplePortrait } from '../components/CouplePortrait';
import { coupleName } from '../model/googleWeather';
import { useCoupleStore } from '../store/useCoupleStore';
import { HAND_BOLD } from '../components/moments/momentUi';
import { BeatingHeart, PressScale } from '../components/moments/motion';
import { AddDreamComposer } from '../components/wishlist/AddDreamComposer';
import { BlankDreamCard, DreamCard } from '../components/wishlist/DreamCard';
import { DreamCategoryArt } from '../components/wishlist/DreamCategoryArt';
import { DreamSky } from '../components/wishlist/DreamSky';
import { JourneyProgress } from '../components/wishlist/JourneyProgress';
import { MutualDreamCard } from '../components/wishlist/MutualDreamCard';
import { RandomDreamReveal } from '../components/wishlist/RandomDreamReveal';
import { WishlistFilterSheet } from '../components/wishlist/WishlistFilterSheet';
import {
  CATEGORY_TINT,
  wishlistErrorText,
} from '../components/wishlist/wishlistUi';
import {
  confirmWishMatch,
  dismissWishMatch,
  pickRandomWish,
} from '../api/wishlistApi';
import {
  WISH_CATEGORIES,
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
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const you = useCoupleStore(state => state.you);
  const partner = useCoupleStore(state => state.partner);
  const portraits = useCoupleStore(state => state.portraits);
  const { home } = usePartnerHome();
  const partnerName = home.data?.partnerName ?? t('wishlist.partnerFallback');

  useWishlistSync();
  const viewQuery = useWishlistView();
  const view = viewQuery.data;

  const [filter, setFilter] = useState<WishFilter>('all');
  const [sort, setSort] = useState<WishSort>('recent');
  const [category, setCategory] = useState<WishCategory | null>(null);
  const [overSky, setOverSky] = useState(true);
  const [skyHeight, setSkyHeight] = useState(0);
  const [adding, setAdding] = useState(false);
  const [presetCategory, setPresetCategory] = useState<WishCategory | null>(
    null,
  );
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

  // Dreams still ahead float first, most wanted first; lived ones fill the gaps.
  const lanterns = useMemo(() => {
    const sorted = sortWishes(view?.wishes ?? [], 'priority');
    return [
      ...sorted.filter(wish => wish.status !== 'completed'),
      ...sorted.filter(wish => wish.status === 'completed'),
    ];
  }, [view]);

  const pendingMatch = view?.matches.find(match => match.status === 'pending');
  const boardEmpty = Boolean(view && view.wishes.length === 0);
  const filteredEmpty = Boolean(
    view && view.wishes.length > 0 && wishes.length === 0,
  );

  const openComposer = (initialCategory: WishCategory | null = null) => {
    setPresetCategory(initialCategory);
    setAdding(true);
  };

  const openWish = (wishId: string) =>
    navigation.navigate('WishDetail', { wishId });

  const surprise = () => {
    setPicking(true);
    setSeenPicks([]);
    setPickedWish(null);
    void reroll([]);
  };

  const saveBoard = (next: WishlistView) => {
    writeWishlist(queryClient, next);
  };

  const reroll = async (seen: string[]) => {
    setPickLoading(true);
    try {
      const wish = await pickRandomWish(seen);
      setPickedWish(wish);
      if (wish) {
        setSeenPicks([...seen, wish.id]);
      }
    } catch (error) {
      setPickedWish(null);
      toast.show(wishlistErrorText(error, t('wishlist.networkError')));
    } finally {
      setPickLoading(false);
    }
  };

  const showBlank = filter === 'all' && !category;
  const columns = [0, 1].map(column =>
    wishes
      .map((wish, index) => ({ wish, index }))
      .filter(item => item.index % 2 === column),
  );

  return (
    <Screen
      scroll={false}
      edges={['left', 'right']}
      style={{ paddingHorizontal: 0, paddingVertical: 0 }}
    >
      {focused ? (
        <StatusBar
          barStyle={
            (overSky && !adding) || theme.mode === 'dark'
              ? 'light-content'
              : 'dark-content'
          }
        />
      ) : null}
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={viewQuery.isRefetching}
            progressViewOffset={insets.top}
            onRefresh={() => {
              void viewQuery.refetch();
            }}
          />
        }
        scrollEventThrottle={32}
        onScroll={event => {
          setOverSky(
            event.nativeEvent.contentOffset.y < skyHeight - insets.top - 12,
          );
        }}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 48 }}
        showsVerticalScrollIndicator={false}
      >
        <View onLayout={event => setSkyHeight(event.nativeEvent.layout.height)}>
          <DreamSky
            wishes={lanterns}
            topInset={insets.top}
            onOpen={openWish}
            onPlant={boardEmpty ? () => openComposer(null) : undefined}
            header={
              <View style={{ paddingHorizontal: theme.spacing.lg }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    minHeight: 56,
                  }}
                >
                  <PressScale
                    accessibilityLabel={t('common.goBack')}
                    onPress={() => navigation.goBack()}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: 'rgba(255,255,255,0.16)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <AppIcon name="chevronLeft" color="#FFFFFF" />
                  </PressScale>
                  <View>
                    <CouplePortrait
                      you={home.data?.youName ?? you}
                      partner={home.data?.partnerName ?? partner}
                      yourPortrait={portraits[coupleName(you)]}
                      partnerPortrait={portraits[coupleName(partner)]}
                      yourImageUrl={home.data?.youAvatarUrl}
                      partnerImageUrl={home.data?.partnerAvatarUrl}
                      showEditBadge={false}
                      size={40}
                      ringColor="#FFF6E4"
                    />
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        bottom: -9,
                        left: 0,
                        right: 0,
                        zIndex: 3,
                        alignItems: 'center',
                      }}
                    >
                      <BeatingHeart size={15} />
                    </View>
                  </View>
                </View>
                <View style={{ paddingRight: 84, gap: 6 }}>
                  <AppText
                    accessibilityRole="header"
                    color="#FFFFFF"
                    style={{
                      fontFamily: HAND_BOLD,
                      fontWeight: 'normal',
                      fontSize: 42,
                      lineHeight: 46,
                    }}
                  >
                    {t('wishlist.sky.title')}
                  </AppText>
                  {view && view.statistics.total > 0 ? (
                    <JourneyProgress stats={view.statistics} />
                  ) : (
                    <AppText color="rgba(255,255,255,0.88)">
                      {t('wishlist.subtitle')}
                    </AppText>
                  )}
                </View>
              </View>
            }
          />
        </View>

        <View
          style={{ paddingHorizontal: theme.spacing.lg, gap: theme.spacing.xl }}
        >
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            <PressScale
              accessibilityLabel={t('wishlist.sky.add')}
              onPress={() => openComposer(null)}
              containerStyle={{ flex: 1 }}
              style={{
                height: 54,
                borderRadius: 27,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                backgroundColor: theme.colors.primary,
                ...theme.shadows.md,
              }}
            >
              <AppIcon name="plus" size="sm" color={theme.colors.onPrimary} />
              <AppText variant="label" color={theme.colors.onPrimary}>
                {t('wishlist.sky.add')}
              </AppText>
            </PressScale>
            {boardEmpty ? null : (
              <PressScale
                accessibilityLabel={t('wishlist.sky.surprise')}
                onPress={surprise}
                style={{
                  height: 54,
                  borderRadius: 27,
                  paddingHorizontal: theme.spacing.lg,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: theme.colors.surface,
                  ...theme.shadows.sm,
                }}
              >
                <AppText style={{ fontSize: 18, lineHeight: 24 }}>🎲</AppText>
                <AppText variant="label">{t('wishlist.sky.surprise')}</AppText>
              </PressScale>
            )}
          </View>

          {home.data && home.data.status !== 'linked' ? (
            <AppText color={theme.colors.textSecondary}>
              {t('wishlist.needPartner')}
            </AppText>
          ) : null}

          {viewQuery.isLoading ? (
            <View style={{ flexDirection: 'row', gap: theme.spacing.lg }}>
              <View style={{ flex: 1 }}>
                <AppSkeleton height={230} />
              </View>
              <View style={{ flex: 1 }}>
                <AppSkeleton height={200} />
              </View>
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

          {boardEmpty ? (
            <View style={{ alignItems: 'center', gap: 4 }}>
              <AppText variant="title" align="center">
                {t('wishlist.emptyTitle')}
              </AppText>
              <AppText color={theme.colors.textSecondary} align="center">
                {t('wishlist.emptyBody')}
              </AppText>
            </View>
          ) : null}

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

          {view && !boardEmpty ? (
            <>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: theme.spacing.sm,
                }}
              >
                <AppText
                  style={{
                    flex: 1,
                    fontFamily: HAND_BOLD,
                    fontWeight: 'normal',
                    fontSize: 32,
                    lineHeight: 36,
                  }}
                >
                  {t('wishlist.board.title')}
                </AppText>
                <PressScale
                  accessibilityLabel={t('wishlist.filterSort')}
                  onPress={() => setFiltersOpen(true)}
                  style={{
                    paddingHorizontal: theme.spacing.md,
                    paddingVertical: 9,
                    borderRadius: theme.radius.pill,
                    backgroundColor: theme.colors.surface,
                  }}
                >
                  <AppText variant="caption" color={theme.colors.primary}>
                    {filter === 'all'
                      ? t('wishlist.filterSort')
                      : t(`wishlist.filters.${filter}`)}
                  </AppText>
                </PressScale>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                }}
              >
                {WISH_CATEGORIES.map(item => {
                  const selected = category === item;
                  return (
                    <PressScale
                      key={item}
                      accessibilityState={{ selected }}
                      onPress={() =>
                        setCategory(current => (current === item ? null : item))
                      }
                      style={{ alignItems: 'center', gap: 6, width: 84 }}
                    >
                      <View
                        style={{
                          width: 70,
                          height: 70,
                          borderRadius: 35,
                          padding: 3,
                          borderWidth: 2.5,
                          borderColor: selected
                            ? theme.colors.primary
                            : CATEGORY_TINT[item].accent,
                          opacity: category && !selected ? 0.5 : 1,
                        }}
                      >
                        <View
                          style={{
                            flex: 1,
                            borderRadius: 30,
                            overflow: 'hidden',
                          }}
                        >
                          <DreamCategoryArt category={item} height={60} />
                        </View>
                      </View>
                      <AppText
                        variant="caption"
                        align="center"
                        numberOfLines={1}
                        color={
                          selected ? theme.colors.primary : theme.colors.text
                        }
                      >
                        {`${t(`wishlist.categories.${item}`)} ${
                          view.statistics.categories[item].total
                        }`}
                      </AppText>
                    </PressScale>
                  );
                })}
              </View>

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
              ) : (
                <View style={{ flexDirection: 'row', gap: theme.spacing.lg }}>
                  {columns.map((items, column) => (
                    <View
                      key={column}
                      style={{
                        flex: 1,
                        gap: theme.spacing.xl,
                        paddingTop: column === 1 ? 22 : 6,
                      }}
                    >
                      {items.map(({ wish, index }) => (
                        <DreamCard
                          key={wish.id}
                          wish={wish}
                          partnerName={partnerName}
                          index={index}
                          onPress={() => openWish(wish.id)}
                        />
                      ))}
                      {showBlank && wishes.length % 2 === column ? (
                        <BlankDreamCard
                          index={wishes.length}
                          onPress={() => openComposer(null)}
                        />
                      ) : null}
                    </View>
                  ))}
                </View>
              )}
            </>
          ) : null}
        </View>
      </ScrollView>

      <AddDreamComposer
        visible={adding}
        initialCategory={presetCategory}
        onClose={() => {
          setAdding(false);
          setPresetCategory(null);
        }}
        onSaved={next => {
          saveBoard(next);
          setAdding(false);
          setPresetCategory(null);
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
          void reroll(seenPicks);
        }}
      />
    </Screen>
  );
}
