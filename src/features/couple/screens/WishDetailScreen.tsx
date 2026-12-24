import { useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  AppButton,
  AppErrorState,
  AppInput,
  AppText,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import { uploadSnapPhoto } from '../api/coupleApi';
import {
  changeWishStatus,
  commentOnWish,
  completeWish,
  deleteWish,
  endWishSurprise,
  planWishDate,
  planWishSurprise,
  reactToWish,
  removeWishReaction,
  updateWishSurprise,
} from '../api/wishlistApi';
import { pickPhoto } from '../../vinyl/media/pickPhoto';
import {
  WISH_REACTIONS,
  WISH_STATUSES,
  wishDaysUntil,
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

function errorText(error: unknown): string {
  return error instanceof AppError
    ? toUserMessage(error)
    : 'Could not reach the server. Try again.';
}

export function WishDetailScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<CoupleStackParamList, 'WishDetail'>>();
  const wishId = route.params.wishId;
  const [note, setNote] = useState('');

  useWishlistSync();
  const detailQuery = useWishDetail(wishId);
  const wish = detailQuery.data;

  const refreshBoard = async () => {
    await queryClient.invalidateQueries({ queryKey: wishlistKeys.view });
    await detailQuery.refetch();
  };

  const statusMutation = useMutation({
    mutationFn: (status: WishStatus) => changeWishStatus(wishId, status),
    onSuccess: view => {
      writeWishlist(queryClient, view);
      void detailQuery.refetch();
    },
    onError: error => toast.show(errorText(error)),
  });

  if (detailQuery.isError) {
    return (
      <PlayFrame kicker={t('wishlist.kicker')} title={t('wishlist.title')}>
        <AppErrorState
          title={t('wishlist.errorTitle')}
          message={errorText(detailQuery.error)}
          actionLabel={t('common.retry')}
          onAction={() => {
            void detailQuery.refetch();
          }}
        />
      </PlayFrame>
    );
  }

  if (!wish) {
    return (
      <PlayFrame kicker={t('wishlist.kicker')} title={t('wishlist.title')}>
        <AppText color={theme.colors.textSecondary}>
          {t('wishlist.loading')}
        </AppText>
      </PlayFrame>
    );
  }

  const days = wish.targetDate
    ? wishDaysUntil(wish.targetDate, new Date())
    : null;
  const myReaction = wish.reactions.find(item => item.mine)?.reaction ?? null;

  return (
    <PlayFrame kicker={t('wishlist.kicker')} title={wish.title}>
      <ScrollView
        contentContainerStyle={{ gap: theme.spacing.lg, paddingBottom: 48 }}
      >
        {wish.coverUrl ? (
          <Image
            source={{ uri: wish.coverUrl }}
            style={{
              width: '100%',
              height: 220,
              borderRadius: theme.radius.xl,
            }}
          />
        ) : null}
        {wish.description ? (
          <AppText color={theme.colors.textSecondary}>
            {wish.description}
          </AppText>
        ) : null}
        <SoftCard>
          <AppText>
            {t(`wishlist.categories.${wish.category}`)} ·{' '}
            {t(`wishlist.statuses.${wish.status}`)} ·{' '}
            {t(`wishlist.priorities.${wish.priority}`)}
          </AppText>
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
          {wish.personalNote ? (
            <AppText variant="caption">{wish.personalNote}</AppText>
          ) : null}
          {days !== null ? (
            <AppText>
              {days > 0
                ? t('wishlist.countdown', { count: days, title: wish.title })
                : days === 0
                ? t('wishlist.countdownToday', { title: wish.title })
                : t('wishlist.countdownPast', { title: wish.title })}
            </AppText>
          ) : null}
        </SoftCard>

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

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: theme.spacing.sm,
          }}
        >
          {WISH_REACTIONS.map(reaction => (
            <AppButton
              key={reaction}
              label={t(`wishlist.reactions.${reaction}`)}
              variant={myReaction === reaction ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => {
                const action =
                  myReaction === reaction
                    ? removeWishReaction(wishId)
                    : reactToWish(wishId, reaction as WishReaction);
                void action
                  .then(view => {
                    writeWishlist(queryClient, view);
                    void detailQuery.refetch();
                  })
                  .catch(error => toast.show(errorText(error)));
              }}
            />
          ))}
        </View>

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: theme.spacing.sm,
          }}
        >
          {WISH_STATUSES.map(status => (
            <AppButton
              key={status}
              label={t(`wishlist.statuses.${status}`)}
              variant={wish.status === status ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => statusMutation.mutate(status)}
            />
          ))}
        </View>

        {!wish.mine && wish.visibility === 'shared' ? (
          <SoftCard>
            <AppText variant="label">{t('wishlist.surpriseTitle')}</AppText>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {t('wishlist.surpriseCaption')}
            </AppText>
            {wish.surprise ? (
              <>
                <AppText>
                  {t(`wishlist.surprise.${wish.surprise.status}`)}
                </AppText>
                <AppButton
                  label={t('wishlist.surprisePurchased')}
                  variant="outline"
                  onPress={() => {
                    void updateWishSurprise(wishId, 'purchased')
                      .then(view => {
                        writeWishlist(queryClient, view);
                        void detailQuery.refetch();
                      })
                      .catch(error => toast.show(errorText(error)));
                  }}
                />
                <AppButton
                  label={t('wishlist.surpriseReady')}
                  variant="outline"
                  onPress={() => {
                    void updateWishSurprise(wishId, 'ready')
                      .then(view => {
                        writeWishlist(queryClient, view);
                        void detailQuery.refetch();
                      })
                      .catch(error => toast.show(errorText(error)));
                  }}
                />
                <AppButton
                  label={t('wishlist.surpriseEnd')}
                  variant="ghost"
                  onPress={() => {
                    void endWishSurprise(wishId)
                      .then(view => {
                        writeWishlist(queryClient, view);
                        void detailQuery.refetch();
                      })
                      .catch(error => toast.show(errorText(error)));
                  }}
                />
              </>
            ) : (
              <AppButton
                label={t('wishlist.surpriseStart')}
                onPress={() => {
                  void planWishSurprise(wishId, 'planning')
                    .then(view => {
                      writeWishlist(queryClient, view);
                      void detailQuery.refetch();
                    })
                    .catch(error => toast.show(errorText(error)));
                }}
              />
            )}
          </SoftCard>
        ) : null}

        {(wish.category === 'places' || wish.category === 'experiences') &&
        wish.status !== 'completed' ? (
          <AppButton
            label={t('wishlist.makeDate')}
            variant="outline"
            onPress={() => {
              const when = new Date();
              when.setDate(when.getDate() + 7);
              when.setHours(20, 0, 0, 0);
              void planWishDate(wishId, when.toISOString())
                .then(view => {
                  writeWishlist(queryClient, view);
                  toast.show(t('wishlist.datePlanned'));
                  void detailQuery.refetch();
                })
                .catch(error => toast.show(errorText(error)));
            }}
          />
        ) : null}

        {wish.status !== 'completed' ? (
          <AppButton
            label={t('wishlist.markComplete')}
            onPress={() => {
              void (async () => {
                try {
                  const photo = await pickPhoto();
                  let mediaKey: string | undefined;
                  if (photo) {
                    mediaKey = await uploadSnapPhoto({
                      fileUri: photo.uri,
                      contentType: photo.contentType,
                    });
                  }
                  const view = await completeWish(wishId, {
                    mediaKey,
                    note: wish.title,
                  });
                  writeWishlist(queryClient, view);
                  toast.show(t('wishlist.completedToast'));
                  await detailQuery.refetch();
                } catch (error) {
                  toast.show(errorText(error));
                }
              })();
            }}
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
            onPress={() => navigation.navigate('Snap' as never)}
          />
        ) : null}

        <SoftCard>
          <AppText variant="label">{t('wishlist.notes')}</AppText>
          {wish.comments.map(comment => (
            <AppText key={comment.id}>
              {comment.mine
                ? t('wishlist.addedMe')
                : t('wishlist.partnerFallback')}
              : {comment.body}
            </AppText>
          ))}
          <AppInput
            label={t('wishlist.addNote')}
            value={note}
            onChangeText={setNote}
          />
          <AppButton
            label={t('common.save')}
            onPress={() => {
              if (note.trim().length === 0) {
                return;
              }
              void commentOnWish(wishId, note.trim())
                .then(detail => {
                  writeWishDetail(queryClient, detail);
                  setNote('');
                  void refreshBoard();
                })
                .catch(error => toast.show(errorText(error)));
            }}
          />
        </SoftCard>

        {wish.history.length > 0 ? (
          <SoftCard>
            <AppText variant="label">{t('wishlist.history')}</AppText>
            {wish.history.map(entry => (
              <AppText
                key={`${entry.createdAt}-${entry.newStatus}`}
                variant="caption"
              >
                {t(`wishlist.statuses.${entry.newStatus}`)}
              </AppText>
            ))}
          </SoftCard>
        ) : null}

        {wish.canDelete ? (
          <AppButton
            label={t('wishlist.deleteWish')}
            variant="danger"
            onPress={() => {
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
                  .catch(error => toast.show(errorText(error)));
              });
            }}
          />
        ) : null}
      </ScrollView>
    </PlayFrame>
  );
}
