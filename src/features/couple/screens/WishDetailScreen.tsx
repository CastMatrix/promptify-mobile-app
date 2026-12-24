import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  AppButton,
  AppErrorState,
  AppIcon,
  AppText,
  Screen,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { QaBackdrop } from '../components/QaBackdrop';
import { AddDreamComposer } from '../components/wishlist/AddDreamComposer';
import {
  DreamCompleteSheet,
  DreamDateSheet,
  DreamOverflowSheet,
  SurprisePlannerSheet,
} from '../components/wishlist/DreamActionSheets';
import { DreamNotes } from '../components/wishlist/DreamNotes';
import { DreamProgressStepper } from '../components/wishlist/DreamProgressStepper';
import { DreamReactionBar } from '../components/wishlist/DreamReactionBar';
import { WishlistHeader } from '../components/wishlist/WishlistHeader';
import {
  categoryTint,
  statusTone,
  wishlistErrorText,
} from '../components/wishlist/wishlistUi';
import { uploadSnapPhoto } from '../api/coupleApi';
import {
  changeWishStatus,
  commentOnWish,
  completeWish,
  deleteWish,
  deleteWishComment,
  endWishSurprise,
  planWishDate,
  planWishSurprise,
  reactToWish,
  removeWishReaction,
  updateWishSurprise,
} from '../api/wishlistApi';
import { pickPhoto, type PickedPhoto } from '../../vinyl/media/pickPhoto';
import {
  wishDaysUntil,
  type SurpriseStatus,
  type WishReaction,
  type WishStatus,
} from '../model/wishlist';
import {
  useWishDetail,
  useWishlistSync,
  wishlistKeys,
  writeWishDetail,
  writeWishlist,
} from '../hooks/useWishlist';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';

export function WishDetailScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const route = useRoute<RouteProp<CoupleStackParamList, 'WishDetail'>>();
  const wishId = route.params.wishId;
  const { home } = usePartnerHome();
  const partnerName = home.data?.partnerName ?? t('wishlist.partnerFallback');

  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [overflow, setOverflow] = useState(false);
  const [surpriseOpen, setSurpriseOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [completePhoto, setCompletePhoto] = useState<PickedPhoto | null>(null);
  const [completing, setCompleting] = useState(false);

  useWishlistSync();
  const detailQuery = useWishDetail(wishId);
  const wish = detailQuery.data;

  const refreshBoard = async () => {
    await queryClient.invalidateQueries({ queryKey: wishlistKeys.view });
    await detailQuery.refetch();
  };

  const applyBoard = (view: Parameters<typeof writeWishlist>[1]) => {
    writeWishlist(queryClient, view);
    void detailQuery.refetch();
  };

  const statusMutation = useMutation({
    mutationFn: (status: WishStatus) => changeWishStatus(wishId, status),
    onSuccess: applyBoard,
    onError: error =>
      toast.show(wishlistErrorText(error, t('wishlist.networkError'))),
  });

  const defaultDate = useMemo(() => {
    if (wish?.plannedAt) {
      return new Date(wish.plannedAt);
    }
    const next = new Date();
    next.setDate(next.getDate() + 1);
    next.setHours(20, 0, 0, 0);
    return next;
  }, [wish?.plannedAt]);

  if (detailQuery.isError) {
    return (
      <Screen
        scroll={false}
        edges={['top', 'left', 'right']}
        backdrop={<QaBackdrop />}
      >
        <WishlistHeader
          eyebrow={t('wishlist.kicker')}
          title={t('wishlist.title')}
          onClose={() => navigation.goBack()}
        />
        <AppErrorState
          title={t('wishlist.errorTitle')}
          message={wishlistErrorText(
            detailQuery.error,
            t('wishlist.networkError'),
          )}
          actionLabel={t('common.retry')}
          onAction={() => {
            void detailQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  if (!wish) {
    return (
      <Screen
        scroll={false}
        edges={['top', 'left', 'right']}
        backdrop={<QaBackdrop />}
      >
        <WishlistHeader
          eyebrow={t('wishlist.kicker')}
          title={t('wishlist.title')}
          onClose={() => navigation.goBack()}
        />
        <AppText color={theme.colors.textSecondary}>
          {t('wishlist.loading')}
        </AppText>
      </Screen>
    );
  }

  const days = wish.targetDate
    ? wishDaysUntil(wish.targetDate, new Date())
    : null;
  const myReaction = wish.reactions.find(item => item.mine)?.reaction ?? null;
  const tone = statusTone(theme, wish.status);
  const canPlanDate =
    (wish.category === 'places' || wish.category === 'experiences') &&
    wish.status !== 'completed';
  const showSurprise = !wish.mine && wish.visibility === 'shared';

  const react = (reaction: WishReaction) => {
    const action =
      myReaction === reaction
        ? removeWishReaction(wishId)
        : reactToWish(wishId, reaction);
    void action
      .then(applyBoard)
      .catch(error =>
        toast.show(wishlistErrorText(error, t('wishlist.networkError'))),
      );
  };

  const finishComplete = async () => {
    setCompleting(true);
    try {
      let mediaKey: string | undefined;
      if (completePhoto) {
        mediaKey = await uploadSnapPhoto({
          fileUri: completePhoto.uri,
          contentType: completePhoto.contentType,
        });
      }
      const view = await completeWish(wishId, {
        mediaKey,
        note: wish.title,
      });
      writeWishlist(queryClient, view);
      toast.show(t('wishlist.completedToast'));
      setCompleteOpen(false);
      setCompletePhoto(null);
      await detailQuery.refetch();
    } catch (error) {
      toast.show(wishlistErrorText(error, t('wishlist.networkError')));
    } finally {
      setCompleting(false);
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
        title={wish.title}
        onClose={() => navigation.goBack()}
        closeLabel={t('common.back')}
        trailing={
          wish.canEdit || wish.canDelete ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('wishlist.moreActions')}
              onPress={() => setOverflow(true)}
              style={{
                width: 40,
                height: 40,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppIcon name="layers" color={theme.colors.textSecondary} />
            </Pressable>
          ) : null
        }
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: theme.spacing.lg, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {wish.coverUrl ? (
          <Image
            source={{ uri: wish.coverUrl }}
            style={{
              width: '100%',
              height: 240,
              borderRadius: theme.radius.xl,
            }}
          />
        ) : (
          <View
            style={{
              height: 120,
              borderRadius: theme.radius.xl,
              backgroundColor: categoryTint(theme, wish.category),
              justifyContent: 'flex-end',
              padding: theme.spacing.lg,
            }}
          >
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {t(`wishlist.categories.${wish.category}`)}
            </AppText>
          </View>
        )}

        {wish.description ? (
          <AppText color={theme.colors.textSecondary}>
            {wish.description}
          </AppText>
        ) : null}

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: theme.spacing.sm,
            alignItems: 'center',
          }}
        >
          <View
            style={{
              backgroundColor: tone.background,
              borderRadius: theme.radius.pill,
              paddingHorizontal: theme.spacing.sm,
              paddingVertical: 3,
            }}
          >
            <AppText variant="caption" color={tone.color}>
              {t(`wishlist.statuses.${wish.status}`)}
            </AppText>
          </View>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t(`wishlist.categories.${wish.category}`)}
          </AppText>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {wish.addedBy === 'both'
              ? t('wishlist.addedBoth')
              : wish.addedBy === 'me'
              ? t('wishlist.addedMe')
              : t('wishlist.addedPartner', { partner: partnerName })}
          </AppText>
        </View>

        <View style={{ gap: theme.spacing.xs }}>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('wishlist.createdAt', {
              date: new Date(wish.createdAt).toLocaleDateString(),
            })}
          </AppText>
          {wish.location ? <AppText>{wish.location}</AppText> : null}
          {wish.estimatedBudget !== null ? (
            <AppText>
              {wish.currency ?? ''} {wish.estimatedBudget}
            </AppText>
          ) : null}
          {days !== null ? (
            <AppText>
              {days > 0
                ? t('wishlist.countdown', { count: days })
                : days === 0
                ? t('wishlist.countdownToday')
                : t('wishlist.countdownPast')}
            </AppText>
          ) : null}
          {wish.plannedAt ? (
            <AppText>
              {t('wishlist.plannedFor', {
                date: new Date(wish.plannedAt).toLocaleString(),
              })}
            </AppText>
          ) : null}
        </View>

        {wish.personalNote ? (
          <View
            style={{
              backgroundColor: theme.colors.surface,
              borderRadius: theme.radius.lg,
              padding: theme.spacing.lg,
              gap: theme.spacing.xs,
            }}
          >
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {t('wishlist.originalNote')}
            </AppText>
            <AppText>{wish.personalNote}</AppText>
          </View>
        ) : null}

        {wish.mediaUrls.map(url => (
          <Image
            key={url}
            source={{ uri: url }}
            style={{
              width: '100%',
              height: 160,
              borderRadius: theme.radius.lg,
            }}
          />
        ))}

        <DreamReactionBar
          reactions={wish.reactions}
          selected={myReaction}
          onSelect={react}
        />

        <DreamProgressStepper
          status={wish.status}
          onSelect={status => {
            if (status === 'completed') {
              if (wish.status !== 'completed') {
                setCompleteOpen(true);
              }
              return;
            }
            statusMutation.mutate(status);
          }}
        />

        {showSurprise ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setSurpriseOpen(true)}
            style={{
              backgroundColor: theme.colors.surface,
              borderRadius: theme.radius.xl,
              padding: theme.spacing.lg,
              gap: theme.spacing.xs,
            }}
          >
            <AppText variant="label">{t('wishlist.surpriseTitle')}</AppText>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {wish.surprise
                ? t(`wishlist.surprise.${wish.surprise.status}`)
                : t('wishlist.surpriseCaption')}
            </AppText>
          </Pressable>
        ) : null}

        {canPlanDate ? (
          <AppButton
            label={t('wishlist.makeDate')}
            variant="outline"
            onPress={() => setDateOpen(true)}
          />
        ) : null}

        {wish.status !== 'completed' ? (
          <AppButton
            label={t('wishlist.markComplete')}
            onPress={() => setCompleteOpen(true)}
          />
        ) : (
          <AppText color={theme.colors.primary}>
            {t('wishlist.cameTrue')}
          </AppText>
        )}

        {wish.memoryId ? (
          <AppButton
            label={t('wishlist.openMemory')}
            variant="outline"
            onPress={() =>
              navigation.navigate('Snap', {
                memoryId: wish.memoryId ?? undefined,
              })
            }
          />
        ) : null}

        <DreamNotes
          comments={wish.comments}
          partnerName={partnerName}
          draft={note}
          onDraft={setNote}
          onSend={() => {
            if (note.trim().length === 0) {
              return;
            }
            void commentOnWish(wishId, note.trim())
              .then(detail => {
                writeWishDetail(queryClient, detail);
                setNote('');
                void refreshBoard();
              })
              .catch(error =>
                toast.show(
                  wishlistErrorText(error, t('wishlist.networkError')),
                ),
              );
          }}
          onDelete={commentId => {
            void confirm({
              title: t('wishlist.deleteNote'),
              message: t('wishlist.deleteNoteConfirm'),
            }).then(ok => {
              if (!ok) {
                return;
              }
              void deleteWishComment(wishId, commentId)
                .then(detail => {
                  writeWishDetail(queryClient, detail);
                  void refreshBoard();
                })
                .catch(error =>
                  toast.show(
                    wishlistErrorText(error, t('wishlist.networkError')),
                  ),
                );
            });
          }}
        />

        {wish.history.length > 0 ? (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText variant="label">{t('wishlist.history')}</AppText>
            {wish.history.map(entry => (
              <AppText
                key={`${entry.createdAt}-${entry.newStatus}`}
                variant="caption"
                color={theme.colors.textSecondary}
              >
                {t(`wishlist.statuses.${entry.newStatus}`)}
              </AppText>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <DreamOverflowSheet
        visible={overflow}
        canEdit={wish.canEdit}
        canDelete={wish.canDelete}
        onClose={() => setOverflow(false)}
        onEdit={() => {
          setOverflow(false);
          setEditing(true);
        }}
        onDelete={() => {
          setOverflow(false);
          void confirm({
            title: t('wishlist.deleteWish'),
            message: t('wishlist.deleteConfirm'),
          }).then(ok => {
            if (!ok) {
              return;
            }
            void deleteWish(wishId)
              .then(view => {
                writeWishlist(queryClient, view);
                navigation.goBack();
              })
              .catch(error =>
                toast.show(
                  wishlistErrorText(error, t('wishlist.networkError')),
                ),
              );
          });
        }}
      />

      <AddDreamComposer
        visible={editing}
        wish={wish}
        onClose={() => setEditing(false)}
        onSaved={next => {
          writeWishlist(queryClient, next);
          setEditing(false);
          void detailQuery.refetch();
        }}
      />

      <SurprisePlannerSheet
        visible={surpriseOpen}
        status={wish.surprise?.status ?? null}
        onClose={() => setSurpriseOpen(false)}
        onStart={() => {
          void planWishSurprise(wishId, 'planning')
            .then(view => {
              applyBoard(view);
            })
            .catch(error =>
              toast.show(wishlistErrorText(error, t('wishlist.networkError'))),
            );
        }}
        onUpdate={(status: SurpriseStatus) => {
          void updateWishSurprise(wishId, status)
            .then(applyBoard)
            .catch(error =>
              toast.show(wishlistErrorText(error, t('wishlist.networkError'))),
            );
        }}
        onEnd={() => {
          void endWishSurprise(wishId)
            .then(view => {
              applyBoard(view);
              setSurpriseOpen(false);
            })
            .catch(error =>
              toast.show(wishlistErrorText(error, t('wishlist.networkError'))),
            );
        }}
      />

      {dateOpen ? (
        <DreamDateSheet
          visible={dateOpen}
          initial={defaultDate}
          onClose={() => setDateOpen(false)}
          onConfirm={when => {
            void planWishDate(wishId, when.toISOString())
              .then(view => {
                applyBoard(view);
                toast.show(t('wishlist.datePlanned'));
                setDateOpen(false);
              })
              .catch(error =>
                toast.show(
                  wishlistErrorText(error, t('wishlist.networkError')),
                ),
              );
          }}
        />
      ) : null}

      <DreamCompleteSheet
        visible={completeOpen}
        photo={completePhoto}
        saving={completing}
        onClose={() => {
          setCompleteOpen(false);
          setCompletePhoto(null);
        }}
        onPickPhoto={() => {
          void pickPhoto()
            .then(photo => {
              if (photo) {
                setCompletePhoto(photo);
              }
            })
            .catch(error =>
              toast.show(wishlistErrorText(error, t('wishlist.networkError'))),
            );
        }}
        onClearPhoto={() => setCompletePhoto(null)}
        onComplete={() => {
          void finishComplete();
        }}
      />
    </Screen>
  );
}
