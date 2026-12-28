import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Animated, {
  FadeInDown,
  LinearTransition,
} from 'react-native-reanimated';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import {
  AppButton,
  AppIcon,
  AppText,
  Screen,
  useToast,
} from '../../../design-system/components';
import type { IconName } from '../../../design-system/components/AppIcon';
import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { CouplePortrait } from '../components/CouplePortrait';
import { QaBackdrop } from '../components/QaBackdrop';
import { SoftCard } from '../components/SoftCard';
import { CategoryArt } from '../components/moments/CategoryArt';
import { KeepsakeCard } from '../components/moments/KeepsakeCard';
import { BeatingHeart, PressScale } from '../components/moments/motion';
import { CATEGORY_LOOK, HAND_REGULAR } from '../components/moments/momentUi';
import {
  useMomentsView,
  useMomentSync,
  useRespondToMoment,
} from '../hooks/useMoments';
import { coupleName } from '../model/googleWeather';
import {
  firstPhoto,
  MOMENT_CATEGORIES,
  pickFeatured,
  type MomentCategory,
  type MomentViewItem,
} from '../model/moment';
import { formatMemoryDate } from '../model/time';
import { useCoupleStore } from '../store/useCoupleStore';

const ACTIONS: {
  id: 'create' | 'memory' | 'celebrate' | 'surprise';
  icon: IconName;
  tint: string;
  ink: string;
  category?: MomentCategory;
}[] = [
  { id: 'create', icon: 'spark', tint: '#EDE1FF', ink: '#7A3FF0' },
  {
    id: 'memory',
    icon: 'layers',
    tint: '#DDF1FB',
    ink: '#24789F',
    category: 'little',
  },
  {
    id: 'celebrate',
    icon: 'calendar',
    tint: '#FFF0CC',
    ink: '#A8660C',
    category: 'celebration',
  },
  {
    id: 'surprise',
    icon: 'mail',
    tint: '#FFE1E6',
    ink: '#C93A57',
    category: 'unexpected',
  },
];

function detailLine(item: MomentViewItem): string {
  return [formatMemoryDate(item.occurredAt), item.locationName]
    .filter(Boolean)
    .join(' · ');
}

export function SpecialMomentScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const you = useCoupleStore(state => state.you);
  const partner = useCoupleStore(state => state.partner);
  const portraits = useCoupleStore(state => state.portraits);
  const { home } = usePartnerHome();
  const [filter, setFilter] = useState<MomentCategory | null>(null);

  useMomentSync();
  const viewQuery = useMomentsView();
  const view = viewQuery.data;
  const moments = view?.moments ?? [];
  const featured = pickFeatured(moments);
  const visible = filter
    ? moments.filter(item => item.category === filter)
    : moments;
  const respond = useRespondToMoment(error =>
    toast.show(
      error instanceof AppError ? toUserMessage(error) : t('errors.generic'),
    ),
  );

  const open = (momentId: string) =>
    navigation.navigate('SpecialMomentDetail', { momentId });
  const create = (category?: MomentCategory) =>
    navigation.navigate(
      'SpecialMomentCreate',
      category ? { category } : undefined,
    );

  return (
    <Screen
      edges={['top', 'left', 'right']}
      backdrop={<QaBackdrop />}
      style={{ gap: theme.spacing.xxl, paddingBottom: theme.spacing.huge }}
    >
      <View style={{ gap: theme.spacing.sm }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.goBack')}
            onPress={() => navigation.goBack()}
            style={{
              width: Dimensions.touchTarget,
              height: Dimensions.touchTarget,
              marginLeft: -theme.spacing.md,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon name="chevronLeft" size="lg" />
          </Pressable>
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
              ringColor={theme.colors.background}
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
        <AppText variant="headline">{t('specialMoment.title')}</AppText>
        <AppText>{t('specialMoment.subtitle')}</AppText>
      </View>

      {!view ? (
        <SoftCard>
          <AppText variant="label">
            {viewQuery.isError ? t('errors.generic') : t('common.loading')}
          </AppText>
          {viewQuery.isError ? (
            <AppButton
              label={t('common.retry')}
              variant="outline"
              onPress={() => {
                void viewQuery.refetch();
              }}
            />
          ) : null}
        </SoftCard>
      ) : (
        <>
          {featured ? (
            <Animated.View entering={FadeInDown.duration(500)}>
              <FeaturedMoment
                item={featured}
                onPress={() => open(featured.id)}
                onFavorite={() =>
                  respond.mutate({
                    momentId: featured.id,
                    favorite: !featured.favorite,
                  })
                }
              />
            </Animated.View>
          ) : (
            <Animated.View
              entering={FadeInDown.duration(500)}
              style={{ alignItems: 'center', gap: theme.spacing.sm }}
            >
              <View
                style={{
                  width: '78%',
                  paddingBottom: theme.spacing.md,
                  transform: [{ rotate: '-3deg' }],
                }}
              >
                <KeepsakeCard
                  template="polaroid"
                  category="first"
                  title={t('specialMoment.ideas.first.one')}
                  detail={t('specialMoment.categories.first.title')}
                  photoUrl={null}
                  stickers={['✨']}
                />
              </View>
              <AppText variant="title" align="center">
                {t('specialMoment.emptyTitle')}
              </AppText>
              <AppText align="center">{t('specialMoment.emptyBody')}</AppText>
            </Animated.View>
          )}

          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.spacing.md,
            }}
          >
            {ACTIONS.map((action, index) => (
              <Animated.View
                key={action.id}
                entering={FadeInDown.delay(120 + index * 70).duration(420)}
                style={{ width: '47%', flexGrow: 1 }}
              >
                <PressScale
                  accessibilityLabel={`${t(
                    `specialMoment.actions.${action.id}`,
                  )}. ${t(`specialMoment.actions.${action.id}Hint`)}`}
                  onPress={() => create(action.category)}
                  style={{
                    minHeight: 150,
                    padding: theme.spacing.lg,
                    gap: theme.spacing.xs,
                    borderRadius: theme.radius.xl,
                    backgroundColor: theme.colors.surface,
                    ...theme.shadows.sm,
                  }}
                >
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 21,
                      marginBottom: theme.spacing.xs,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: action.tint,
                    }}
                  >
                    <AppIcon name={action.icon} color={action.ink} />
                  </View>
                  <AppText variant="label">
                    {t(`specialMoment.actions.${action.id}`)}
                  </AppText>
                  <AppText variant="caption" color={theme.colors.textSecondary}>
                    {t(`specialMoment.actions.${action.id}Hint`)}
                  </AppText>
                </PressScale>
              </Animated.View>
            ))}
          </View>

          <View style={{ gap: theme.spacing.md }}>
            <AppText variant="title">{t('specialMoment.chapters')}</AppText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -theme.spacing.xl }}
              contentContainerStyle={{
                gap: theme.spacing.md,
                paddingHorizontal: theme.spacing.xl,
                paddingVertical: theme.spacing.xs,
              }}
            >
              {MOMENT_CATEGORIES.map(category => {
                const selected = filter === category;
                const count = moments.filter(
                  item => item.category === category,
                ).length;
                const look = CATEGORY_LOOK[category];
                return (
                  <PressScale
                    key={category}
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${t(
                      `specialMoment.categories.${category}.title`,
                    )}, ${count}`}
                    onPress={() => {
                      if (count === 0) {
                        create(category);
                      } else {
                        setFilter(selected ? null : category);
                      }
                    }}
                    style={{
                      width: 172,
                      height: 212,
                      borderRadius: theme.radius.xl,
                      overflow: 'hidden',
                      backgroundColor: look.sky,
                      borderWidth: 2.5,
                      borderColor: selected ? look.accent : 'transparent',
                    }}
                  >
                    <CategoryArt category={category} height={112} />
                    <View style={{ padding: theme.spacing.md, gap: 2 }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}
                      >
                        <AppText
                          variant="label"
                          color={look.ink}
                          numberOfLines={1}
                          style={{ flex: 1 }}
                        >
                          {t(`specialMoment.categories.${category}.title`)}
                        </AppText>
                        {count > 0 ? (
                          <AppText variant="label" color={look.ink}>
                            {count}
                          </AppText>
                        ) : null}
                      </View>
                      <AppText
                        variant="caption"
                        color={look.ink}
                        numberOfLines={3}
                      >
                        {t(`specialMoment.categories.${category}.hint`)}
                      </AppText>
                    </View>
                  </PressScale>
                );
              })}
            </ScrollView>
          </View>

          {moments.length > 0 ? (
            <View style={{ gap: theme.spacing.lg }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <AppText variant="title">
                  {filter
                    ? t(`specialMoment.categories.${filter}.title`)
                    : t('specialMoment.collection')}
                </AppText>
                {filter ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setFilter(null)}
                    style={{ minHeight: 44, justifyContent: 'center' }}
                  >
                    <AppText variant="label" color={theme.colors.primary}>
                      {t('specialMoment.showAll')}
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
              {visible.length === 0 && filter ? (
                <View style={{ gap: theme.spacing.md }}>
                  <AppText>{t('specialMoment.emptyCategory')}</AppText>
                  <AppButton
                    label={t('specialMoment.actions.create')}
                    onPress={() => create(filter)}
                  />
                </View>
              ) : null}
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  rowGap: theme.spacing.xl,
                }}
              >
                {visible.map((item, index) => (
                  <Animated.View
                    key={item.id}
                    layout={LinearTransition.duration(260)}
                    entering={FadeInDown.delay(
                      Math.min(index, 6) * 60,
                    ).duration(380)}
                    style={{ width: '47%' }}
                  >
                    <PressScale
                      accessibilityLabel={`${item.title}, ${detailLine(item)}`}
                      onPress={() => open(item.id)}
                    >
                      <View
                        style={{
                          transform: [
                            { rotate: index % 2 === 0 ? '-2deg' : '1.6deg' },
                          ],
                        }}
                      >
                        <KeepsakeCard
                          compact
                          template={item.template}
                          category={item.category}
                          title={item.title}
                          detail={detailLine(item)}
                          photoUrl={firstPhoto(item)}
                          stickers={item.stickers.slice(0, 2)}
                        />
                      </View>
                    </PressScale>
                  </Animated.View>
                ))}
              </View>
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function FeaturedMoment({
  item,
  onPress,
  onFavorite,
}: {
  item: MomentViewItem;
  onPress: () => void;
  onFavorite: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const photo = firstPhoto(item);
  const loved = item.favorite || item.partnerFavorite;
  return (
    <View>
      <PressScale
        accessibilityLabel={`${item.title}, ${detailLine(item)}`}
        onPress={onPress}
        style={{
          height: 380,
          borderRadius: 28,
          overflow: 'hidden',
          backgroundColor: CATEGORY_LOOK[item.category].ground,
          justifyContent: 'flex-end',
        }}
      >
        <View style={StyleSheet.absoluteFill}>
          {photo ? (
            <Image
              source={{ uri: photo }}
              resizeMode="cover"
              style={{ width: '100%', height: '100%' }}
            />
          ) : (
            <CategoryArt category={item.category} height={380} />
          )}
        </View>
        <View style={StyleSheet.absoluteFill}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0.25" stopColor="#1B1024" stopOpacity="0" />
                <Stop offset="1" stopColor="#1B1024" stopOpacity="0.88" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#shade)" />
          </Svg>
        </View>
        <View style={{ padding: theme.spacing.xl, gap: theme.spacing.xs }}>
          <AppText variant="label" color="#FFD9E4">
            {t(loved ? 'specialMoment.favourite' : 'specialMoment.latest')}
          </AppText>
          <AppText variant="title" color="#FFFFFF" numberOfLines={2}>
            {item.title}
          </AppText>
          <AppText variant="caption" color="#F3E8F7">
            {detailLine(item)}
          </AppText>
          {item.note ? (
            <AppText
              color="#FFFFFF"
              numberOfLines={2}
              style={{
                fontFamily: HAND_REGULAR,
                fontSize: 23,
                lineHeight: 27,
              }}
            >
              {`“${item.note}”`}
            </AppText>
          ) : null}
        </View>
      </PressScale>
      <PressScale
        accessibilityLabel={t(
          item.favorite
            ? 'specialMoment.removeFavourite'
            : 'specialMoment.addFavourite',
        )}
        accessibilityState={{ selected: item.favorite }}
        onPress={onFavorite}
        containerStyle={{ position: 'absolute', top: 14, right: 14 }}
        style={{
          width: 46,
          height: 46,
          borderRadius: 23,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255,255,255,0.92)',
        }}
      >
        <AppIcon
          name="today"
          size="lg"
          filled={item.favorite}
          color="#E8476A"
        />
      </PressScale>
    </View>
  );
}
