import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import {
  useIsFocused,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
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
import { HAND_BOLD, JOURNAL_SERIF } from '../components/moments/momentUi';
import { PressScale } from '../components/moments/motion';
import { AddDreamComposer } from '../components/wishlist/AddDreamComposer';
import {
  DreamCompleteSheet,
  DreamDateSheet,
  DreamOverflowSheet,
  SurprisePlannerSheet,
} from '../components/wishlist/DreamActionSheets';
import { DreamCategoryArt } from '../components/wishlist/DreamCategoryArt';
import { DreamNotes } from '../components/wishlist/DreamNotes';
import {
  DreamProgressStepper,
  PHASE_EMOJI,
} from '../components/wishlist/DreamProgressStepper';
import { DreamReactionBar } from '../components/wishlist/DreamReactionBar';
import { WishlistHeader } from '../components/wishlist/WishlistHeader';
import {
  CATEGORY_TINT,
  parseYmd,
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
import type { IconName } from '../../../design-system/components/AppIcon';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';

const HERO_HEIGHT = 430;
const FACTS_OVERLAP = 38;
const HISTORY_PREVIEW = 3;

function shortDay(date: Date): string {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function shortTime(date: Date): string {
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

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

  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const [overPhoto, setOverPhoto] = useState(true);
  const [wholeStory, setWholeStory] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [overflow, setOverflow] = useState(false);
  const [surpriseOpen, setSurpriseOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [completePhoto, setCompletePhoto] = useState<PickedPhoto | null>(null);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', event => {
      const keyboardTop = event.endCoordinates.screenY;
      setKeyboardHeight(event.endCoordinates.height);
      // Wait for the extra bottom padding, then lift the note box clear.
      setTimeout(() => {
        TextInput.State.currentlyFocusedInput()?.measureInWindow(
          (_x, y, _width, height) => {
            const overlap = y + height + 32 - keyboardTop;
            if (overlap > 0) {
              scrollRef.current?.scrollTo({
                y: scrollY.current + overlap,
                animated: true,
              });
            }
          },
        );
      }, 80);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardHeight(0),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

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
  const look = CATEGORY_TINT[wish.category];
  const canPlanDate =
    (wish.category === 'places' || wish.category === 'experiences') &&
    wish.status !== 'completed';
  const showSurprise = !wish.mine && wish.visibility === 'shared';
  const ownerLabel =
    wish.addedBy === 'both'
      ? t('wishlist.addedBoth')
      : wish.addedBy === 'me'
      ? t('wishlist.addedMe')
      : t('wishlist.addedPartner', { partner: partnerName });
  const lived = wish.status === 'completed';
  const target = wish.targetDate ? parseYmd(wish.targetDate) : null;
  const planned = wish.plannedAt ? new Date(wish.plannedAt) : null;
  const facts: { value: string; label: string }[] = [];
  if (!lived && days !== null && days >= 0) {
    facts.push(
      days === 0
        ? { value: '🎉', label: t('wishlist.countdownToday') }
        : {
            value: String(days),
            label: t('wishlist.detail.daysToGo', { count: days }),
          },
    );
  }
  if (planned) {
    facts.push({ value: shortDay(planned), label: shortTime(planned) });
  } else if (target) {
    facts.push({
      value: shortDay(target),
      label:
        !lived && days !== null && days < 0
          ? t('wishlist.countdownPast')
          : t('wishlist.detail.targetDay'),
    });
  }
  if (wish.estimatedBudget !== null) {
    facts.push({
      value: `${wish.currency ?? ''} ${wish.estimatedBudget}`.trim(),
      label: t('wishlist.detail.budget'),
    });
  }
  facts.push({
    value: shortDay(new Date(wish.createdAt)),
    label: t('wishlist.detail.added'),
  });
  // Saving the same phase twice in a row is one step of the story.
  const steps = wish.history.filter(
    (entry, index) => entry.newStatus !== wish.history[index - 1]?.newStatus,
  );
  const story = wholeStory ? steps : steps.slice(-HISTORY_PREVIEW);
  const heading = {
    fontFamily: HAND_BOLD,
    fontWeight: 'normal',
    fontSize: 28,
    lineHeight: 32,
  } as const;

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
      edges={['left', 'right']}
      backdrop={<QaBackdrop />}
      style={{ paddingHorizontal: 0, paddingVertical: 0 }}
    >
      {focused ? (
        <StatusBar
          barStyle={
            (overPhoto && !editing) || theme.mode === 'dark'
              ? 'light-content'
              : 'dark-content'
          }
        />
      ) : null}
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        onScroll={event => {
          scrollY.current = event.nativeEvent.contentOffset.y;
          setOverPhoto(
            event.nativeEvent.contentOffset.y < HERO_HEIGHT - insets.top - 96,
          );
        }}
        contentContainerStyle={{
          paddingBottom:
            insets.bottom +
            48 +
            (Platform.OS === 'android' ? keyboardHeight : 0),
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* The photo carries the title, the place and whose dream it is */}
        <View
          style={{
            height: HERO_HEIGHT,
            borderBottomLeftRadius: 36,
            borderBottomRightRadius: 36,
            overflow: 'hidden',
            backgroundColor: look.accent,
          }}
        >
          {wish.coverUrl ? (
            <Image
              source={{ uri: wish.coverUrl }}
              resizeMode="cover"
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <DreamCategoryArt category={wish.category} height={HERO_HEIGHT} />
          )}
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient
                  id="dreamDetailScrim"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <Stop offset="0" stopColor="#1B1224" stopOpacity={0.5} />
                  <Stop offset="0.28" stopColor="#1B1224" stopOpacity={0} />
                  <Stop offset="0.5" stopColor="#1B1224" stopOpacity={0.08} />
                  <Stop offset="1" stopColor="#1B1224" stopOpacity={0.88} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#dreamDetailScrim)" />
            </Svg>
          </View>
          <View
            style={{
              position: 'absolute',
              left: theme.spacing.xl,
              right: theme.spacing.xl,
              bottom: FACTS_OVERLAP + 20,
              gap: 6,
            }}
          >
            <AppText variant="caption" color="#FFE9C9">
              {`${look.emoji} ${t(`wishlist.categories.${wish.category}`)}${
                wish.mutual ? `  ·  💞 ${t('wishlist.mutualBadge')}` : ''
              }`}
            </AppText>
            <AppText
              accessibilityRole="header"
              color="#FFFFFF"
              numberOfLines={3}
              style={{
                fontFamily: HAND_BOLD,
                fontWeight: 'normal',
                fontSize: 44,
                lineHeight: 46,
              }}
            >
              {wish.title}
            </AppText>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
            >
              {wish.location ? (
                <AppIcon name="pin" size="sm" color="#FFFFFF" />
              ) : null}
              <AppText
                color="rgba(255,255,255,0.92)"
                numberOfLines={1}
                style={{ flexShrink: 1 }}
              >
                {[wish.location, ownerLabel].filter(Boolean).join('  ·  ')}
              </AppText>
            </View>
          </View>
        </View>

        {/* Key facts in equal columns, resting on the edge of the photo */}
        <View
          style={{
            flexDirection: 'row',
            marginTop: -FACTS_OVERLAP,
            marginHorizontal: theme.spacing.xl,
            paddingVertical: theme.spacing.md,
            borderRadius: 24,
            backgroundColor: theme.colors.surface,
            ...theme.shadows.md,
          }}
        >
          {facts.map((fact, index) => (
            <View
              key={fact.label}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingHorizontal: 6,
                borderLeftWidth: index === 0 ? 0 : 1,
                borderLeftColor: theme.colors.border,
              }}
            >
              <AppText
                variant="title"
                numberOfLines={1}
                adjustsFontSizeToFit
                color={index === 0 ? theme.colors.primary : theme.colors.text}
              >
                {fact.value}
              </AppText>
              <AppText
                variant="caption"
                align="center"
                numberOfLines={1}
                color={theme.colors.textSecondary}
              >
                {fact.label}
              </AppText>
            </View>
          ))}
        </View>

        <View
          style={{
            paddingHorizontal: theme.spacing.xl,
            paddingTop: theme.spacing.xl,
            gap: 28,
          }}
        >
          {wish.description ? (
            <AppText
              style={{
                fontFamily: JOURNAL_SERIF,
                fontSize: 19,
                lineHeight: 29,
              }}
            >
              {wish.description}
            </AppText>
          ) : null}

          {wish.personalNote ? (
            <View
              style={{
                borderLeftWidth: 3,
                borderLeftColor: look.accent,
                paddingLeft: theme.spacing.md,
                gap: 4,
              }}
            >
              <AppText variant="caption" color={theme.colors.textSecondary}>
                {`🔒 ${t('wishlist.originalNote')}`}
              </AppText>
              <AppText
                style={{
                  fontFamily: HAND_BOLD,
                  fontWeight: 'normal',
                  fontSize: 22,
                  lineHeight: 27,
                }}
              >
                {wish.personalNote}
              </AppText>
            </View>
          ) : null}

          {wish.mediaUrls.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -theme.spacing.xl }}
              contentContainerStyle={{
                gap: theme.spacing.sm,
                paddingHorizontal: theme.spacing.xl,
              }}
            >
              {wish.mediaUrls.map(url => (
                <Image
                  key={url}
                  source={{ uri: url }}
                  resizeMode="cover"
                  style={{ width: 150, height: 190, borderRadius: 20 }}
                />
              ))}
            </ScrollView>
          ) : null}

          <DreamReactionBar
            reactions={wish.reactions}
            selected={myReaction}
            onSelect={react}
          />

          <DreamProgressStepper
            status={wish.status}
            onSelect={status => {
              if (status === 'completed') {
                if (!lived) {
                  setCompleteOpen(true);
                }
                return;
              }
              statusMutation.mutate(status);
            }}
          />

          {lived ? (
            <View style={{ alignItems: 'center', gap: theme.spacing.md }}>
              <AppText align="center" style={heading}>
                {`✨ ${t('wishlist.cameTrue')}`}
              </AppText>
              {wish.memoryId ? (
                <AppButton
                  label={t('wishlist.openMemory')}
                  onPress={() =>
                    navigation.navigate('Snap', {
                      memoryId: wish.memoryId ?? undefined,
                    })
                  }
                />
              ) : null}
            </View>
          ) : null}

          {canPlanDate || showSurprise ? (
            <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
              {canPlanDate ? (
                <ActionTile
                  icon="calendar"
                  tint={theme.mode === 'dark' ? '#4A3220' : '#FFE9CF'}
                  ink={theme.mode === 'dark' ? '#F0C49A' : '#7D4314'}
                  title={t('wishlist.makeDate')}
                  onPress={() => setDateOpen(true)}
                />
              ) : null}
              {showSurprise ? (
                <ActionTile
                  icon="lock"
                  tint={theme.mode === 'dark' ? '#46262E' : '#FFE0E8'}
                  ink={theme.mode === 'dark' ? '#F5B5C6' : '#7D2743'}
                  title={t('wishlist.surpriseTitle')}
                  hint={
                    wish.surprise
                      ? t(`wishlist.surprise.${wish.surprise.status}`)
                      : undefined
                  }
                  onPress={() => setSurpriseOpen(true)}
                />
              ) : null}
            </View>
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

          {story.length > 0 ? (
            <View style={{ gap: theme.spacing.md }}>
              <AppText style={heading}>{t('wishlist.history')}</AppText>
              <View>
                {story.map((entry, index) => {
                  const last = index === story.length - 1;
                  return (
                    <View
                      key={`${entry.createdAt}-${entry.newStatus}-${index}`}
                      style={{ flexDirection: 'row', gap: theme.spacing.md }}
                    >
                      <View style={{ alignItems: 'center' }}>
                        <View
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 17,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: theme.colors.surface,
                          }}
                        >
                          <AppText style={{ fontSize: 15, lineHeight: 20 }}>
                            {PHASE_EMOJI[entry.newStatus]}
                          </AppText>
                        </View>
                        {last ? null : (
                          <View
                            style={{
                              width: 2,
                              height: 18,
                              backgroundColor: theme.colors.primary,
                              opacity: 0.35,
                            }}
                          />
                        )}
                      </View>
                      <View
                        style={{
                          flex: 1,
                          height: 34,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <AppText variant="label">
                          {t(`wishlist.statuses.${entry.newStatus}`)}
                        </AppText>
                        <AppText
                          variant="caption"
                          color={theme.colors.textSecondary}
                        >
                          {shortDay(new Date(entry.createdAt))}
                        </AppText>
                      </View>
                    </View>
                  );
                })}
              </View>
              {steps.length > HISTORY_PREVIEW ? (
                <PressScale
                  onPress={() => setWholeStory(current => !current)}
                  style={{ alignSelf: 'flex-start', paddingVertical: 8 }}
                >
                  <AppText variant="label" color={theme.colors.primary}>
                    {wholeStory
                      ? t('wishlist.detail.showLess')
                      : t('wishlist.detail.showAll')}
                  </AppText>
                </PressScale>
              ) : null}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Clear over the photo, a titled bar once the photo has scrolled away */}
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          paddingTop: insets.top + 6,
          paddingBottom: 8,
          paddingHorizontal: theme.spacing.lg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          backgroundColor: overPhoto ? 'transparent' : theme.colors.background,
        }}
      >
        <RoundButton
          icon="chevronLeft"
          label={t('common.goBack')}
          onPress={() => navigation.goBack()}
        />
        <View pointerEvents="none" style={{ flex: 1 }}>
          {overPhoto ? null : (
            <AppText
              numberOfLines={1}
              style={{
                fontFamily: HAND_BOLD,
                fontWeight: 'normal',
                fontSize: 26,
                lineHeight: 32,
              }}
            >
              {wish.title}
            </AppText>
          )}
        </View>
        {wish.canEdit || wish.canDelete ? (
          <RoundButton
            icon="layers"
            label={t('wishlist.moreActions')}
            onPress={() => setOverflow(true)}
          />
        ) : null}
      </View>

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

function RoundButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <PressScale
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(27,18,36,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppIcon name={icon} color="#FFFFFF" />
    </PressScale>
  );
}

function ActionTile({
  icon,
  tint,
  ink,
  title,
  hint,
  onPress,
}: {
  icon: IconName;
  tint: string;
  ink: string;
  title: string;
  hint?: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <PressScale
      accessibilityLabel={hint ? `${title}, ${hint}` : title}
      onPress={onPress}
      containerStyle={{ flex: 1 }}
      style={{
        minHeight: 104,
        borderRadius: 24,
        padding: theme.spacing.lg,
        justifyContent: 'space-between',
        gap: theme.spacing.sm,
        backgroundColor: tint,
      }}
    >
      <AppIcon name={icon} color={ink} />
      <View>
        <AppText variant="label" color={ink}>
          {title}
        </AppText>
        {hint ? (
          <AppText variant="caption" color={ink}>
            {hint}
          </AppText>
        ) : null}
      </View>
    </PressScale>
  );
}
