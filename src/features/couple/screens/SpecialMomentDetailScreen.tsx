import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Video from 'react-native-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import {
  AppButton,
  AppIcon,
  AppText,
  AppTextArea,
  Screen,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import type { IconName } from '../../../design-system/components/AppIcon';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { deleteMoment } from '../api/momentApi';
import { PlayFrame } from '../components/PlayFrame';
import { CategoryArt } from '../components/moments/CategoryArt';
import { HeartBurst, PressScale } from '../components/moments/motion';
import { ReliveMoment } from '../components/moments/ReliveMoment';
import {
  CATEGORY_LOOK,
  HAND_BOLD,
  HAND_REGULAR,
  REACTIONS,
} from '../components/moments/momentUi';
import {
  momentsKeys,
  useMomentsView,
  useMomentSync,
  useRespondToMoment,
} from '../hooks/useMoments';
import type { MomentViewItem } from '../model/moment';
import { useCoupleStore } from '../store/useCoupleStore';

const HERO_HEIGHT = 420;
const DOUBLE_TAP_MS = 280;

export function SpecialMomentDetailScreen() {
  const { t } = useTranslation();
  const route =
    useRoute<RouteProp<CoupleStackParamList, 'SpecialMomentDetail'>>();
  useMomentSync();
  const viewQuery = useMomentsView();
  const moment = viewQuery.data?.moments.find(
    item => item.id === route.params.momentId,
  );
  if (!moment) {
    return (
      <PlayFrame kicker="" title={t('specialMoment.title')}>
        <AppText>
          {viewQuery.isLoading
            ? t('common.loading')
            : viewQuery.isError
            ? t('errors.generic')
            : t('specialMoment.gone')}
        </AppText>
      </PlayFrame>
    );
  }
  return <MemoryBook moment={moment} />;
}

function MemoryBook({ moment }: { moment: MomentViewItem }) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const reducedMotion = useReducedMotion();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const partner = useCoupleStore(state => state.partner);
  const look = CATEGORY_LOOK[moment.category];
  const dark = theme.mode === 'dark';
  const paper = dark ? '#262029' : '#FFFBF2';

  const firstPhotoIndex = moment.media.findIndex(
    item => item.mediaType === 'photo',
  );
  const [active, setActive] = useState(Math.max(0, firstPhotoIndex));
  const [burst, setBurst] = useState(0);
  const [reliving, setReliving] = useState(false);
  const [covered, setCovered] = useState(!reducedMotion);
  const [draft, setDraft] = useState(moment.myComment ?? '');
  const lastTap = useRef(0);
  const shown = moment.media[active] ?? moment.media[0];

  const showError = (error: unknown) =>
    toast.show(
      error instanceof AppError ? toUserMessage(error) : t('errors.generic'),
    );
  const respond = useRespondToMoment(showError);
  const remove = useMutation({
    mutationFn: deleteMoment,
    onSuccess: view => {
      navigation.goBack();
      queryClient.setQueryData(momentsKeys.view, view);
    },
    onError: showError,
  });

  const react = (emoji: string) => {
    const clearing = moment.myReaction === emoji;
    respond.mutate({ momentId: moment.id, reaction: clearing ? null : emoji });
    if (!clearing && emoji === '❤️') {
      setBurst(current => current + 1);
    }
  };

  const tapHero = () => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      setBurst(current => current + 1);
      if (moment.myReaction !== '❤️') {
        respond.mutate({ momentId: moment.id, reaction: '❤️' });
      }
    } else {
      lastTap.current = now;
    }
  };

  const confirmDelete = async () => {
    if (
      await confirm({
        title: t('specialMoment.deleteMoment'),
        message: t('specialMoment.deleteMomentMessage'),
        confirmLabel: t('specialMoment.deleteMoment'),
        destructive: true,
      })
    ) {
      remove.mutate(moment.id);
    }
  };

  const date = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'long',
  }).format(new Date(moment.occurredAt));

  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <Screen
        edges={['left', 'right']}
        style={{
          paddingHorizontal: 0,
          paddingVertical: 0,
          gap: 0,
          backgroundColor: paper,
        }}
      >
        <View style={{ height: HERO_HEIGHT, backgroundColor: look.ground }}>
          <Animated.View
            key={shown?.url ?? 'art'}
            entering={reducedMotion ? undefined : FadeIn.duration(350)}
            style={StyleSheet.absoluteFill}
          >
            {shown?.mediaType === 'video' ? (
              <Video
                source={{ uri: shown.url }}
                controls
                paused
                resizeMode="contain"
                playInBackground={false}
                style={{ flex: 1, backgroundColor: '#000000' }}
              />
            ) : (
              <Pressable
                accessibilityRole="imagebutton"
                accessibilityLabel={moment.title}
                accessibilityHint={t('specialMoment.detail.loveA11y')}
                onPress={tapHero}
                style={{ flex: 1 }}
              >
                {shown ? (
                  <Image
                    source={{ uri: shown.url }}
                    resizeMode="cover"
                    style={{ width: '100%', height: '100%' }}
                  />
                ) : (
                  <CategoryArt
                    category={moment.category}
                    height={HERO_HEIGHT}
                  />
                )}
              </Pressable>
            )}
          </Animated.View>
          <HeartBurst trigger={burst} />
          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              top: insets.top + theme.spacing.sm,
              left: theme.spacing.lg,
              right: theme.spacing.lg,
              flexDirection: 'row',
              gap: theme.spacing.sm,
            }}
          >
            <RoundButton
              icon="chevronLeft"
              label={t('common.goBack')}
              onPress={() => navigation.goBack()}
            />
            <View pointerEvents="none" style={{ flex: 1 }} />
            <RoundButton
              icon="today"
              filled={moment.favorite}
              color="#E8476A"
              label={t(
                moment.favorite
                  ? 'specialMoment.removeFavourite'
                  : 'specialMoment.addFavourite',
              )}
              onPress={() => {
                if (!moment.favorite) {
                  setBurst(current => current + 1);
                }
                respond.mutate({
                  momentId: moment.id,
                  favorite: !moment.favorite,
                });
              }}
            />
            {moment.mine ? (
              <RoundButton
                icon="trash"
                label={t('specialMoment.deleteMoment')}
                disabled={remove.isPending}
                onPress={() => {
                  void confirmDelete();
                }}
              />
            ) : null}
          </View>
        </View>

        <View
          style={{
            flexGrow: 1,
            marginTop: -28,
            padding: theme.spacing.xxl,
            paddingBottom: insets.bottom + theme.spacing.huge,
            gap: theme.spacing.xl,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            backgroundColor: paper,
          }}
        >
          <View style={{ gap: theme.spacing.sm }}>
            <AppText variant="label" color={dark ? look.ground : look.ink}>
              {`${moment.emoji}  ${moment.occasionLabel}`}
            </AppText>
            <AppText
              style={{
                fontFamily: HAND_BOLD,
                fontWeight: 'normal',
                fontSize: 40,
                lineHeight: 44,
              }}
            >
              {moment.title}
            </AppText>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                columnGap: theme.spacing.lg,
                rowGap: theme.spacing.xs,
              }}
            >
              <Fact icon="calendar" text={date} />
              {moment.locationName ? (
                <Fact icon="pin" text={moment.locationName} />
              ) : null}
            </View>
            {moment.stickers.length > 0 ? (
              <AppText style={{ fontSize: 24, lineHeight: 32 }}>
                {moment.stickers.join(' ')}
              </AppText>
            ) : null}
          </View>

          <AppButton
            label={t('specialMoment.relive.button')}
            size="lg"
            onPress={() => setReliving(true)}
          />

          {moment.note ? (
            <AppText
              style={{ fontFamily: HAND_REGULAR, fontSize: 25, lineHeight: 34 }}
            >
              {moment.note}
            </AppText>
          ) : null}

          {moment.media.length > 1 ? (
            <View style={{ gap: theme.spacing.md }}>
              <AppText variant="label">
                {t('specialMoment.detail.gallery')}
              </AppText>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginHorizontal: -theme.spacing.xxl }}
                contentContainerStyle={{
                  gap: theme.spacing.md,
                  paddingHorizontal: theme.spacing.xxl,
                  paddingVertical: theme.spacing.sm,
                }}
              >
                {moment.media.map((item, index) => (
                  <PressScale
                    key={item.url}
                    accessibilityLabel={t('specialMoment.detail.showMedia', {
                      index: index + 1,
                    })}
                    accessibilityState={{ selected: index === active }}
                    onPress={() => setActive(index)}
                    style={{
                      padding: 5,
                      paddingBottom: 14,
                      backgroundColor: '#FFFFFF',
                      borderWidth: 2,
                      borderColor:
                        index === active ? theme.colors.primary : '#FFFFFF',
                      ...theme.shadows.sm,
                    }}
                  >
                    {item.mediaType === 'photo' ? (
                      <Image
                        source={{ uri: item.url }}
                        style={{ width: 104, height: 104 }}
                      />
                    ) : (
                      <View
                        style={{
                          width: 104,
                          height: 104,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: '#2A2033',
                        }}
                      >
                        <AppIcon name="play" size="lg" color="#FFFFFF" />
                      </View>
                    )}
                  </PressScale>
                ))}
              </ScrollView>
            </View>
          ) : null}

          <View style={{ gap: theme.spacing.md }}>
            <AppText variant="label">{t('specialMoment.detail.react')}</AppText>
            <View
              style={{ flexDirection: 'row', justifyContent: 'space-between' }}
            >
              {REACTIONS.map(emoji => {
                const selected = moment.myReaction === emoji;
                return (
                  <PressScale
                    key={emoji}
                    accessibilityLabel={t('reaction.reactA11y', { emoji })}
                    accessibilityState={{ selected }}
                    onPress={() => react(emoji)}
                    style={{
                      width: 54,
                      height: 54,
                      borderRadius: 27,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: selected
                        ? look.ground
                        : dark
                        ? '#3A3240'
                        : '#F6EEE2',
                    }}
                  >
                    <AppText style={{ fontSize: 26, lineHeight: 33 }}>
                      {emoji}
                    </AppText>
                  </PressScale>
                );
              })}
            </View>
            {moment.partnerReaction ? (
              <Animated.View
                key={moment.partnerReaction}
                entering={reducedMotion ? undefined : FadeInDown}
              >
                <AppText>
                  {t('specialMoment.detail.partnerReacted', {
                    partner,
                    emoji: moment.partnerReaction,
                  })}
                </AppText>
              </Animated.View>
            ) : null}
          </View>

          <View style={{ gap: theme.spacing.md }}>
            <AppText variant="label">
              {t('specialMoment.detail.comments')}
            </AppText>
            {moment.partnerComment ? (
              <Note
                name={partner}
                text={moment.partnerComment}
                background={dark ? '#3A3240' : '#F1E7FF'}
              />
            ) : null}
            {moment.myComment ? (
              <Note
                name={t('specialMoment.detail.you')}
                text={moment.myComment}
                background={dark ? '#463042' : '#FFE9EE'}
              />
            ) : null}
            <AppTextArea
              label={t('specialMoment.detail.commentLabel')}
              value={draft}
              onChangeText={setDraft}
              placeholder={t('specialMoment.detail.commentPlaceholder')}
              maxLength={500}
            />
            {draft.trim() !== (moment.myComment ?? '') ? (
              <AppButton
                label={t('specialMoment.detail.saveComment')}
                variant="outline"
                loading={respond.isPending}
                onPress={() =>
                  respond.mutate({
                    momentId: moment.id,
                    comment: draft.trim() || null,
                  })
                }
              />
            ) : null}
          </View>

          <AppText variant="caption" align="center">
            {moment.mine
              ? t('specialMoment.detail.createdByYou')
              : t('specialMoment.detail.createdBy', { partner })}
          </AppText>
        </View>
      </Screen>

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: insets.top + 20,
        }}
      >
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="statusBar" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={paper} stopOpacity={0.92} />
              <Stop offset="0.6" stopColor={paper} stopOpacity={0.75} />
              <Stop offset="1" stopColor={paper} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#statusBar)" />
        </Svg>
      </View>

      {covered ? (
        <BookCover moment={moment} onOpened={() => setCovered(false)} />
      ) : null}
      {reliving ? (
        <ReliveMoment
          moment={moment}
          partner={partner}
          onClose={() => setReliving(false)}
        />
      ) : null}
    </View>
  );
}

/** The cover swings open on its spine, once, when the memory is opened. */
function BookCover({
  moment,
  onOpened,
}: {
  moment: MomentViewItem;
  onOpened: () => void;
}) {
  const look = CATEGORY_LOOK[moment.category];
  const turn = useSharedValue(0);
  const opened = useRef(onOpened);
  useEffect(() => {
    const finish = () => opened.current();
    turn.value = withDelay(
      380,
      withTiming(
        1,
        { duration: 850, easing: Easing.inOut(Easing.cubic) },
        finished => {
          if (finished) {
            runOnJS(finish)();
          }
        },
      ),
    );
  }, [turn]);
  const animated = useAnimatedStyle(() => ({
    opacity: turn.value < 0.8 ? 1 : (1 - turn.value) / 0.2,
    transform: [{ perspective: 1400 }, { rotateY: `${turn.value * -100}deg` }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        StyleSheet.absoluteFill,
        {
          transformOrigin: 'left center',
          backgroundColor: look.accent,
          borderLeftWidth: 22,
          borderLeftColor: look.ink,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 36,
        },
        animated,
      ]}
    >
      <View
        style={{
          alignSelf: 'stretch',
          alignItems: 'center',
          gap: 12,
          paddingVertical: 48,
          paddingHorizontal: 20,
          borderWidth: 2,
          borderRadius: 12,
          borderColor: 'rgba(255,255,255,0.65)',
        }}
      >
        <View
          style={{
            padding: 14,
            borderRadius: 48,
            backgroundColor: 'rgba(255,255,255,0.92)',
          }}
        >
          <AppText style={{ fontSize: 44, lineHeight: 56 }}>
            {moment.emoji}
          </AppText>
        </View>
        <AppText
          color="#FFFFFF"
          align="center"
          style={{
            fontFamily: HAND_BOLD,
            fontWeight: 'normal',
            fontSize: 40,
            lineHeight: 46,
          }}
        >
          {moment.title}
        </AppText>
      </View>
    </Animated.View>
  );
}

function RoundButton({
  icon,
  label,
  color = '#2C2420',
  filled = false,
  disabled = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  color?: string;
  filled?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <PressScale
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.92)',
      }}
    >
      <AppIcon name={icon} color={color} filled={filled} />
    </PressScale>
  );
}

function Fact({ icon, text }: { icon: IconName; text: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.xs,
      }}
    >
      <AppIcon name={icon} size="sm" color={theme.colors.textSecondary} />
      <AppText variant="label" color={theme.colors.textSecondary}>
        {text}
      </AppText>
    </View>
  );
}

function Note({
  name,
  text,
  background,
}: {
  name: string;
  text: string;
  background: string;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        padding: theme.spacing.lg,
        gap: 2,
        borderRadius: theme.radius.xl,
        backgroundColor: background,
      }}
    >
      <AppText variant="caption">{name}</AppText>
      <AppText style={{ fontFamily: HAND_REGULAR, fontSize: 22 }}>
        {text}
      </AppText>
    </View>
  );
}
