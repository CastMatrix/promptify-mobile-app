import { useMemo, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';

import {
  AppButton,
  AppDatePicker,
  AppEmptyState,
  AppErrorState,
  AppInput,
  AppModal,
  AppText,
  AppTextArea,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { formatNumber } from '../../../localization/formatting';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import { uploadSnapPhoto } from '../api/coupleApi';
import {
  confirmWishMatch,
  createWish,
  dismissWishMatch,
  pickRandomWish,
} from '../api/wishlistApi';
import { pickPhoto, type PickedPhoto } from '../../vinyl/media/pickPhoto';
import {
  WISH_CATEGORIES,
  WISH_OWNERSHIPS,
  WISH_PRIORITIES,
  WISH_VISIBILITIES,
  filterWishes,
  sortWishes,
  wishDaysUntil,
  type WishCategory,
  type WishFilter,
  type WishOwnership,
  type WishPriority,
  type WishSort,
  type WishView,
  type WishVisibility,
  type WishlistView,
} from '../model/wishlist';
import {
  useWishlistSync,
  useWishlistView,
  writeWishlist,
} from '../hooks/useWishlist';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';

const FILTERS: WishFilter[] = [
  'all',
  'mine',
  'partner',
  'shared',
  'mutual',
  'completed',
];
const SORTS: WishSort[] = ['recent', 'oldest', 'priority', 'target'];

const CATEGORY_TINT: Record<WishCategory, { light: string; dark: string }> = {
  places: { light: '#E7F3EA', dark: '#24382C' },
  experiences: { light: '#FDEBD8', dark: '#4A3220' },
  things: { light: '#FAE0E4', dark: '#46262E' },
  future: { light: '#E8E4FB', dark: '#2E2A4A' },
};

function errorText(error: unknown): string {
  return error instanceof AppError
    ? toUserMessage(error)
    : 'Could not reach the server. Try again.';
}

function ymd(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function WishlistScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const { home } = usePartnerHome();
  const partnerName = home.data?.partnerName ?? t('wishlist.partnerFallback');
  const scrollRef = useRef<ScrollViewInstance | null>(null);

  useWishlistSync();
  const viewQuery = useWishlistView();
  const view = viewQuery.data;

  const [filter, setFilter] = useState<WishFilter>('all');
  const [sort, setSort] = useState<WishSort>('recent');
  const [adding, setAdding] = useState(false);
  const [picking, setPicking] = useState(false);
  const [pickedWish, setPickedWish] = useState<WishView | null>(null);
  const [seenPicks, setSeenPicks] = useState<string[]>([]);

  const wishes = useMemo(() => {
    if (!view) {
      return [];
    }
    return sortWishes(filterWishes(view.wishes, filter), sort);
  }, [filter, sort, view]);

  const pendingMatch = view?.matches.find(match => match.status === 'pending');

  const saveBoard = (next: WishlistView) => {
    writeWishlist(queryClient, next);
  };

  const reroll = async () => {
    try {
      const wish = await pickRandomWish(seenPicks);
      setPickedWish(wish);
      if (wish) {
        setSeenPicks(current => [...current, wish.id]);
      }
    } catch (error) {
      toast.show(errorText(error));
    }
  };

  return (
    <PlayFrame kicker={t('wishlist.kicker')} title={t('wishlist.title')}>
      <ScrollView
        ref={scrollRef}
        refreshControl={
          <RefreshControl
            refreshing={viewQuery.isRefetching}
            onRefresh={() => {
              void viewQuery.refetch();
            }}
          />
        }
        contentContainerStyle={{ gap: theme.spacing.lg, paddingBottom: 48 }}
      >
        <AppText color={theme.colors.textSecondary}>
          {t('wishlist.subtitle')}
        </AppText>
        {home.data?.status !== 'linked' ? (
          <AppText color={theme.colors.textSecondary}>
            {t('wishlist.needPartner')}
          </AppText>
        ) : null}

        {viewQuery.isLoading ? (
          <AppText color={theme.colors.textSecondary}>
            {t('wishlist.loading')}
          </AppText>
        ) : null}
        {viewQuery.isError ? (
          <AppErrorState
            title={t('wishlist.errorTitle')}
            message={errorText(viewQuery.error)}
            actionLabel={t('common.retry')}
            onAction={() => {
              void viewQuery.refetch();
            }}
          />
        ) : null}

        {view ? (
          <SoftCard>
            <AppText variant="label">{t('wishlist.journey')}</AppText>
            <AppText variant="title">
              {t('wishlist.journeyCount', {
                done: formatNumber(view.statistics.completed),
                total: formatNumber(view.statistics.total),
              })}
            </AppText>
            <View
              style={{
                height: 8,
                borderRadius: 8,
                backgroundColor: theme.colors.border,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${view.statistics.percent}%`,
                  height: 8,
                  backgroundColor: theme.colors.primary,
                }}
              />
            </View>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {t('wishlist.journeyMeta', {
                pending: formatNumber(view.statistics.pending),
                percent: formatNumber(view.statistics.percent),
              })}
            </AppText>
          </SoftCard>
        ) : null}

        {view ? (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.spacing.sm,
            }}
          >
            {WISH_CATEGORIES.map(category => {
              const stats = view.statistics.categories[category];
              return (
                <View
                  key={category}
                  style={{
                    width: '48%',
                    padding: theme.spacing.md,
                    borderRadius: theme.radius.xl,
                    backgroundColor:
                      theme.mode === 'dark'
                        ? CATEGORY_TINT[category].dark
                        : CATEGORY_TINT[category].light,
                    gap: theme.spacing.xs,
                  }}
                >
                  <AppText variant="label">
                    {t(`wishlist.categories.${category}`)}
                  </AppText>
                  <AppText variant="caption" color={theme.colors.textSecondary}>
                    {t('wishlist.categoryCount', {
                      done: formatNumber(stats.completed),
                      total: formatNumber(stats.total),
                    })}
                  </AppText>
                </View>
              );
            })}
          </View>
        ) : null}

        {pendingMatch ? (
          <SoftCard>
            <AppText variant="title">{t('wishlist.mutualTitle')}</AppText>
            <AppText color={theme.colors.textSecondary}>
              {t('wishlist.mutualBody')}
            </AppText>
            <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
              <AppButton
                label={t('wishlist.confirmMatch')}
                fullWidth={false}
                onPress={() => {
                  void confirmWishMatch(pendingMatch.id)
                    .then(saveBoard)
                    .catch(error => toast.show(errorText(error)));
                }}
              />
              <AppButton
                label={t('wishlist.dismissMatch')}
                variant="outline"
                fullWidth={false}
                onPress={() => {
                  void dismissWishMatch(pendingMatch.id)
                    .then(saveBoard)
                    .catch(error => toast.show(errorText(error)));
                }}
              />
            </View>
          </SoftCard>
        ) : null}

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: theme.spacing.sm,
          }}
        >
          <AppButton
            label={t('wishlist.addWish')}
            fullWidth={false}
            onPress={() => setAdding(true)}
          />
          <AppButton
            label={t('wishlist.pickAdventure')}
            variant="outline"
            fullWidth={false}
            onPress={() => {
              setPicking(true);
              setSeenPicks([]);
              void reroll();
            }}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            {FILTERS.map(option => (
              <AppButton
                key={option}
                label={t(`wishlist.filters.${option}`)}
                variant={filter === option ? 'primary' : 'outline'}
                fullWidth={false}
                onPress={() => setFilter(option)}
              />
            ))}
          </View>
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            {SORTS.map(option => (
              <AppButton
                key={option}
                label={t(`wishlist.sorts.${option}`)}
                variant={sort === option ? 'primary' : 'ghost'}
                fullWidth={false}
                onPress={() => setSort(option)}
              />
            ))}
          </View>
        </ScrollView>

        {view && wishes.length === 0 && !viewQuery.isLoading ? (
          <AppEmptyState
            title={t('wishlist.emptyTitle')}
            message={t('wishlist.emptyBody')}
            actionLabel={t('wishlist.addWish')}
            onAction={() => setAdding(true)}
          />
        ) : null}

        {wishes.map(wish => (
          <WishCard
            key={wish.id}
            wish={wish}
            partnerName={partnerName}
            onPress={() =>
              navigation.navigate('WishDetail', { wishId: wish.id })
            }
          />
        ))}
      </ScrollView>

      <AddWishModal
        visible={adding}
        onClose={() => setAdding(false)}
        onSaved={next => {
          saveBoard(next);
          setAdding(false);
        }}
      />

      <AppModal
        visible={picking}
        title={t('wishlist.pickAdventure')}
        onClose={() => setPicking(false)}
      >
        {pickedWish ? (
          <>
            <AppText variant="title">{pickedWish.title}</AppText>
            {pickedWish.description ? (
              <AppText color={theme.colors.textSecondary}>
                {pickedWish.description}
              </AppText>
            ) : null}
            <AppButton
              label={t('wishlist.openWish')}
              onPress={() => {
                setPicking(false);
                navigation.navigate('WishDetail', { wishId: pickedWish.id });
              }}
            />
            <AppButton
              label={t('wishlist.reroll')}
              variant="outline"
              onPress={() => {
                void reroll();
              }}
            />
          </>
        ) : (
          <AppText color={theme.colors.textSecondary}>
            {t('wishlist.pickEmpty')}
          </AppText>
        )}
      </AppModal>
    </PlayFrame>
  );
}

function WishCard({
  wish,
  partnerName,
  onPress,
}: {
  wish: WishView;
  partnerName: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const days = wish.targetDate
    ? wishDaysUntil(wish.targetDate, new Date())
    : null;
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <SoftCard>
        {wish.coverUrl ? (
          <Image
            source={{ uri: wish.coverUrl }}
            style={{
              width: '100%',
              height: 140,
              borderRadius: theme.radius.lg,
            }}
          />
        ) : null}
        <AppText variant="title">{wish.title}</AppText>
        {wish.description ? (
          <AppText color={theme.colors.textSecondary} numberOfLines={2}>
            {wish.description}
          </AppText>
        ) : null}
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t(`wishlist.categories.${wish.category}`)} ·{' '}
          {wish.addedBy === 'both'
            ? t('wishlist.addedBoth')
            : wish.addedBy === 'me'
            ? t('wishlist.addedMe')
            : t('wishlist.addedPartner', { partner: partnerName })}{' '}
          · {t(`wishlist.priorities.${wish.priority}`)} ·{' '}
          {t(`wishlist.statuses.${wish.status}`)}
        </AppText>
        {wish.mutual ? (
          <AppText variant="label" color={theme.colors.primary}>
            {t('wishlist.mutualBadge')}
          </AppText>
        ) : null}
        {days !== null ? (
          <AppText variant="caption">
            {days > 0
              ? t('wishlist.countdown', { count: days, title: wish.title })
              : days === 0
              ? t('wishlist.countdownToday', { title: wish.title })
              : t('wishlist.countdownPast', { title: wish.title })}
          </AppText>
        ) : null}
        {wish.reactions.length > 0 ? (
          <AppText variant="caption">
            {wish.reactions
              .map(item => t(`wishlist.reactions.${item.reaction}`))
              .join('  ')}
          </AppText>
        ) : null}
      </SoftCard>
    </Pressable>
  );
}

function AddWishModal({
  visible,
  onClose,
  onSaved,
}: {
  visible: boolean;
  onClose: () => void;
  onSaved: (view: WishlistView) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<WishCategory>('experiences');
  const [ownership, setOwnership] = useState<WishOwnership>('both');
  const [visibility, setVisibility] = useState<WishVisibility>('shared');
  const [priority, setPriority] = useState<WishPriority>('soon');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [budget, setBudget] = useState('');
  const [target, setTarget] = useState<Date | null>(null);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setTitle('');
    setDescription('');
    setPhotos([]);
    setLocation('');
    setNote('');
    setBudget('');
    setTarget(null);
  };

  const save = async () => {
    if (title.trim().length === 0) {
      toast.show(t('wishlist.titleRequired'));
      return;
    }
    setSaving(true);
    try {
      const mediaKeys: string[] = [];
      for (const photo of photos) {
        mediaKeys.push(
          await uploadSnapPhoto({
            fileUri: photo.uri,
            contentType: photo.contentType,
          }),
        );
      }
      const budgetValue = budget.trim() ? Number(budget.trim()) : undefined;
      const next = await createWish({
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        ownership,
        visibility,
        priority,
        location: location.trim() || undefined,
        personalNote: note.trim() || undefined,
        estimatedBudget:
          budgetValue !== undefined && Number.isInteger(budgetValue)
            ? budgetValue
            : undefined,
        currency: budgetValue !== undefined ? 'INR' : undefined,
        targetDate: target ? ymd(target) : undefined,
        coverKey: mediaKeys[0],
        mediaKeys: mediaKeys.slice(1),
      });
      reset();
      onSaved(next);
    } catch (error) {
      toast.show(errorText(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppModal visible={visible} title={t('wishlist.addWish')} onClose={onClose}>
      <ScrollView contentContainerStyle={{ gap: theme.spacing.md }}>
        <AppInput
          label={t('common.title')}
          value={title}
          onChangeText={setTitle}
        />
        <AppTextArea
          label={t('wishlist.description')}
          value={description}
          onChangeText={setDescription}
        />
        <ChipRow
          options={WISH_CATEGORIES}
          value={category}
          labelFor={option => t(`wishlist.categories.${option}`)}
          onChange={setCategory}
        />
        <ChipRow
          options={WISH_OWNERSHIPS}
          value={ownership}
          labelFor={option => t(`wishlist.ownership.${option}`)}
          onChange={setOwnership}
        />
        <ChipRow
          options={WISH_VISIBILITIES}
          value={visibility}
          labelFor={option => t(`wishlist.visibility.${option}`)}
          onChange={setVisibility}
        />
        <ChipRow
          options={WISH_PRIORITIES}
          value={priority}
          labelFor={option => t(`wishlist.priorities.${option}`)}
          onChange={setPriority}
        />
        <AppInput
          label={t('wishlist.location')}
          value={location}
          onChangeText={setLocation}
        />
        <AppInput
          label={t('wishlist.budget')}
          value={budget}
          onChangeText={setBudget}
          keyboardType="number-pad"
        />
        <AppInput
          label={t('wishlist.personalNote')}
          value={note}
          onChangeText={setNote}
        />
        <AppDatePicker
          label={t('wishlist.targetDate')}
          value={target ?? new Date()}
          onChange={setTarget}
        />
        <AppButton
          label={t('wishlist.addPhoto')}
          variant="outline"
          onPress={() => {
            void pickPhoto()
              .then(photo => {
                if (photo) {
                  setPhotos(current => [...current, photo].slice(0, 6));
                }
              })
              .catch(error => toast.show(errorText(error)));
          }}
        />
        {photos.map(photo => (
          <Pressable
            key={photo.uri}
            onPress={() =>
              setPhotos(current =>
                current.filter(item => item.uri !== photo.uri),
              )
            }
          >
            <Image
              source={{ uri: photo.uri }}
              style={{
                width: '100%',
                height: 120,
                borderRadius: theme.radius.lg,
              }}
            />
            <AppText variant="caption">{t('wishlist.removePhoto')}</AppText>
          </Pressable>
        ))}
        <AppButton
          label={saving ? t('wishlist.saving') : t('common.save')}
          onPress={() => {
            void save();
          }}
        />
      </ScrollView>
    </AppModal>
  );
}

function ChipRow<T extends string>({
  options,
  value,
  labelFor,
  onChange,
}: {
  options: readonly T[];
  value: T;
  labelFor: (option: T) => string;
  onChange: (option: T) => void;
}) {
  const theme = useTheme();
  return (
    <View
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}
    >
      {options.map(option => (
        <AppButton
          key={option}
          label={labelFor(option)}
          variant={value === option ? 'primary' : 'outline'}
          fullWidth={false}
          onPress={() => onChange(option)}
        />
      ))}
    </View>
  );
}
