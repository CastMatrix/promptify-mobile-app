import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Image, Pressable, ScrollView, View } from 'react-native';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInRight, ZoomIn } from 'react-native-reanimated';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import {
  AppButton,
  AppDatePicker,
  AppIcon,
  AppInput,
  AppText,
  AppTextArea,
  Screen,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { uploadSnapMedia } from '../api/coupleApi';
import { reverseMapPlace, searchMapPlaces } from '../api/memoryMapApi';
import {
  createCustomOccasion,
  createMoment,
  deleteCustomOccasion,
} from '../api/momentApi';
import { QaBackdrop } from '../components/QaBackdrop';
import { SoftCard } from '../components/SoftCard';
import { CategoryArt } from '../components/moments/CategoryArt';
import { KeepsakeCard } from '../components/moments/KeepsakeCard';
import { PressScale } from '../components/moments/motion';
import { SaveTogether } from '../components/moments/SaveTogether';
import {
  CATEGORY_LOOK,
  STICKERS,
  TITLE_IDEA_KEYS,
} from '../components/moments/momentUi';
import { momentsKeys, useMomentsView } from '../hooks/useMoments';
import {
  pickMemoryMedia,
  type PickedMemoryMedia,
} from '../media/pickMemoryMedia';
import {
  EMOJI_CHOICES,
  MAX_MOMENT_MEDIA,
  MAX_MOMENT_STICKERS,
  MOMENT_CATEGORIES,
  MOMENT_TEMPLATES,
  type CustomOccasionView,
  type MomentCategory,
  type MomentTemplate,
} from '../model/moment';
import type { PlaceHit } from '../model/memoryMap';
import { formatMemoryDate } from '../model/time';
import { useCoupleStore } from '../store/useCoupleStore';

const STEP_KEYS = ['one', 'two', 'three', 'four'] as const;

export function SpecialMomentCreateScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const route =
    useRoute<RouteProp<CoupleStackParamList, 'SpecialMomentCreate'>>();
  const partner = useCoupleStore(state => state.partner);
  const occasions = useMomentsView().data?.occasions ?? [];
  const preset = route.params?.category ?? null;

  const [step, setStep] = useState(preset ? 1 : 0);
  const [category, setCategory] = useState<MomentCategory>(preset ?? 'little');
  const [occasion, setOccasion] = useState<CustomOccasionView | null>(null);
  const [media, setMedia] = useState<PickedMemoryMedia[]>([]);
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [when, setWhen] = useState(() => new Date());
  const [dateTouched, setDateTouched] = useState(false);
  const [location, setLocation] = useState('');
  /** A place picked from search suggestions; its coordinates pin on Memory Map. */
  const [pickedPlace, setPickedPlace] = useState<PlaceHit | null>(null);
  const [placeHits, setPlaceHits] = useState<PlaceHit[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [searchedFor, setSearchedFor] = useState('');
  const [stickers, setStickers] = useState<string[]>([]);
  const [template, setTemplate] = useState<MomentTemplate>('polaroid');
  const [attempted, setAttempted] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  /** Finished uploads survive a failed save, so a retry only sends the rest. */
  const uploaded = useRef(new Map<string, string>());
  const placeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const placeRun = useRef(0);

  const showError = (error: unknown) =>
    toast.show(
      error instanceof AppError ? toUserMessage(error) : t('errors.generic'),
    );
  const createMutation = useMutation({
    mutationFn: createMoment,
    onSuccess: view => {
      queryClient.setQueryData(momentsKeys.view, view);
      void queryClient.invalidateQueries({
        queryKey: ['couple', 'memory-map'],
      });
    },
  });

  const saving = progress !== null;
  const dirty =
    title.trim() !== '' ||
    story.trim() !== '' ||
    location.trim() !== '' ||
    pickedPlace !== null ||
    media.length > 0 ||
    stickers.length > 0;
  const cover = media.find(item => item.mediaType === 'photo')?.uri ?? null;
  const detail = [formatMemoryDate(when.toISOString()), location.trim()]
    .filter(Boolean)
    .join(' · ');

  const leave = useCallback(async () => {
    if (
      !dirty ||
      (await confirm({
        title: t('specialMoment.create.discardTitle'),
        message: t('specialMoment.create.discardMessage'),
        confirmLabel: t('specialMoment.create.discard'),
        destructive: true,
      }))
    ) {
      navigation.goBack();
    }
  }, [confirm, dirty, navigation, t]);

  const back = useCallback(() => {
    if (saving) {
      return;
    }
    if (savedId) {
      navigation.goBack();
    } else if (step > 0) {
      setStep(step - 1);
    } else {
      void leave();
    }
  }, [leave, navigation, savedId, saving, step]);

  useEffect(
    () => () => {
      if (placeTimer.current) {
        clearTimeout(placeTimer.current);
      }
      placeRun.current += 1;
    },
    [],
  );

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        back();
        return true;
      },
    );
    return () => subscription.remove();
  }, [back]);

  const addMedia = async () => {
    try {
      const picked = await pickMemoryMedia(
        MAX_MOMENT_MEDIA - media.length,
        true,
      );
      setMedia(current =>
        [
          ...current,
          ...picked.filter(item => !current.some(own => own.uri === item.uri)),
        ].slice(0, MAX_MOMENT_MEDIA),
      );
      const taken = new Date(
        picked.find(item => item.exif.capturedAt)?.exif.capturedAt ?? '',
      );
      if (!dateTouched && taken.getTime() <= Date.now()) {
        setWhen(taken);
      }
      const located = picked.find(
        item =>
          item.exif.hasGps &&
          item.exif.latitude !== null &&
          item.exif.longitude !== null,
      );
      if (
        located &&
        location.trim() === '' &&
        located.exif.latitude !== null &&
        located.exif.longitude !== null
      ) {
        reverseMapPlace(located.exif.latitude, located.exif.longitude)
          .then(place => {
            const name =
              place?.placeName ?? place?.city ?? place?.formattedAddress;
            if (name) {
              setLocation(current => (current.trim() === '' ? name : current));
            }
          })
          .catch(() => undefined);
      }
    } catch (error) {
      showError(error);
    }
  };

  /**
   * Typing in "Where were you?" searches real places (Memory Map's search);
   * picking one saves place name + coordinates so the moment pins on the map.
   * Free text still works — it is saved as the place name without a pin.
   * Editing the text after picking drops the picked coordinates again.
   */
  const changeLocation = (text: string) => {
    setLocation(text);
    if (placeTimer.current) {
      clearTimeout(placeTimer.current);
    }
    const chosen =
      pickedPlace?.placeName ?? pickedPlace?.formattedAddress ?? null;
    if (pickedPlace && text !== chosen) {
      setPickedPlace(null);
    }
    const query = text.trim();
    if (query.length < 3 || query === chosen) {
      placeRun.current += 1;
      setPlaceHits([]);
      setSearchingPlaces(false);
      return;
    }
    const run = ++placeRun.current;
    setSearchingPlaces(true);
    placeTimer.current = setTimeout(() => {
      searchMapPlaces(query)
        .then(hits => {
          if (placeRun.current === run) {
            setPlaceHits(hits);
            setSearchedFor(query);
            setSearchingPlaces(false);
          }
        })
        .catch(() => {
          if (placeRun.current === run) {
            setPlaceHits([]);
            setSearchedFor(query);
            setSearchingPlaces(false);
          }
        });
    }, 400);
  };

  const choosePlace = (hit: PlaceHit) => {
    if (placeTimer.current) {
      clearTimeout(placeTimer.current);
    }
    placeRun.current += 1;
    setSearchingPlaces(false);
    setPlaceHits([]);
    setSearchedFor('');
    setPickedPlace(hit);
    setLocation(hit.placeName ?? hit.formattedAddress ?? hit.city ?? location);
  };

  const toggleSticker = (sticker: string) => {
    if (stickers.includes(sticker)) {
      setStickers(stickers.filter(item => item !== sticker));
    } else if (stickers.length < MAX_MOMENT_STICKERS) {
      setStickers([...stickers, sticker]);
    } else {
      toast.show(t('specialMoment.create.stickerLimit'));
    }
  };

  const next = () => {
    if (step === 1 && title.trim() === '') {
      setAttempted(true);
      return;
    }
    setStep(step + 1);
  };

  const save = async () => {
    if (saving) {
      return;
    }
    setProgress(0);
    try {
      const attachments = [];
      for (const [index, item] of media.entries()) {
        setProgress(index + 1);
        const mediaKey =
          uploaded.current.get(item.uri) ??
          (await uploadSnapMedia({
            fileUri: item.uri,
            contentType: item.contentType,
            purpose:
              item.mediaType === 'video' ? 'capsule-video' : 'snap-photo',
          }));
        uploaded.current.set(item.uri, mediaKey);
        attachments.push({
          mediaKey,
          mediaType: item.mediaType,
          capturedAt: item.exif.capturedAt ?? undefined,
          latitude: item.exif.hasGps ? item.exif.latitude : undefined,
          longitude: item.exif.hasGps ? item.exif.longitude : undefined,
        });
      }
      const primaryGeo = media.find(
        item =>
          item.exif.hasGps &&
          item.exif.latitude !== null &&
          item.exif.longitude !== null,
      );
      const capturedDates = media
        .map(item => item.exif.capturedAt)
        .filter((value): value is string => typeof value === 'string')
        .sort();
      const known = new Set(
        queryClient
          .getQueryData<Awaited<ReturnType<typeof createMoment>>>(
            momentsKeys.view,
          )
          ?.moments.map(item => item.id),
      );
      const view = await createMutation.mutateAsync({
        emoji: occasion?.emoji ?? CATEGORY_LOOK[category].emoji,
        title: title.trim(),
        note: story.trim() || undefined,
        occasionRef: occasion?.id ?? category,
        occasionLabel:
          occasion?.label ?? t(`specialMoment.categories.${category}.title`),
        occurredAt: when.toISOString(),
        category,
        template,
        locationName: location.trim() || undefined,
        latitude:
          pickedPlace?.latitude ?? primaryGeo?.exif.latitude ?? undefined,
        longitude:
          pickedPlace?.longitude ?? primaryGeo?.exif.longitude ?? undefined,
        capturedAt: capturedDates[0] ?? undefined,
        locationSource: pickedPlace
          ? 'manual_selection'
          : primaryGeo
          ? 'photo_exif'
          : undefined,
        stickers,
        media: attachments,
      });
      const created =
        view.moments.find(
          item =>
            item.mine && !known.has(item.id) && item.title === title.trim(),
        ) ??
        view.moments.find(item => item.mine && item.title === title.trim());
      setSavedId(created?.id ?? '');
    } catch (error) {
      showError(error);
    } finally {
      setProgress(null);
    }
  };

  const card = (
    <KeepsakeCard
      template={template}
      category={category}
      title={title.trim()}
      note={story.trim()}
      detail={detail}
      photoUrl={cover}
      stickers={stickers}
    />
  );

  if (savedId !== null) {
    return (
      <Screen backdrop={<QaBackdrop />}>
        <SaveTogether
          card={card}
          partner={partner}
          onOpen={() =>
            savedId
              ? navigation.replace('SpecialMomentDetail', { momentId: savedId })
              : navigation.goBack()
          }
          onDone={() => navigation.goBack()}
        />
      </Screen>
    );
  }

  return (
    <Screen key={step} backdrop={<QaBackdrop />}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <HeaderButton
          icon="chevronLeft"
          label={t('common.goBack')}
          disabled={saving}
          onPress={back}
        />
        <View
          accessible
          accessibilityLabel={t('specialMoment.create.step', {
            step: step + 1,
            total: STEP_KEYS.length,
          })}
          style={{ flexDirection: 'row', gap: 6 }}
        >
          {STEP_KEYS.map((key, index) => (
            <View
              key={key}
              style={{
                width: index === step ? 28 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor:
                  index <= step ? theme.colors.primary : theme.colors.surface,
              }}
            />
          ))}
        </View>
        <HeaderButton
          icon="close"
          label={t('common.close')}
          disabled={saving}
          onPress={() => {
            void leave();
          }}
        />
      </View>

      <Animated.View
        entering={FadeInRight.duration(320)}
        style={{ gap: theme.spacing.xl }}
      >
        <AppText variant="headline">
          {t(`specialMoment.create.${STEP_KEYS[step] ?? 'one'}`)}
        </AppText>

        {step === 0 ? (
          <>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: theme.spacing.md,
              }}
            >
              {MOMENT_CATEGORIES.map((option, index) => (
                <Animated.View
                  key={option}
                  entering={ZoomIn.delay(index * 55).duration(260)}
                  style={{ width: '47%', flexGrow: 1 }}
                >
                  <PressScale
                    onPress={() => {
                      setCategory(option);
                      setOccasion(null);
                      setStep(1);
                    }}
                    style={{
                      borderRadius: theme.radius.xl,
                      overflow: 'hidden',
                      backgroundColor: CATEGORY_LOOK[option].sky,
                    }}
                  >
                    <CategoryArt category={option} height={104} />
                    <AppText
                      variant="label"
                      align="center"
                      color={CATEGORY_LOOK[option].ink}
                      style={{ padding: theme.spacing.md }}
                    >
                      {t(`specialMoment.categories.${option}.pick`)}
                    </AppText>
                  </PressScale>
                </Animated.View>
              ))}
            </View>
            <OwnOccasions
              occasions={occasions}
              onError={showError}
              onPick={picked => {
                setCategory('little');
                setOccasion(picked);
                setStep(1);
              }}
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <View style={{ gap: theme.spacing.sm }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  gap: theme.spacing.md,
                  paddingVertical: theme.spacing.sm,
                  paddingRight: theme.spacing.sm,
                }}
              >
                {media.map((item, index) => (
                  <Animated.View key={item.uri} entering={ZoomIn.duration(240)}>
                    <View
                      style={{
                        width: 112,
                        height: 132,
                        borderRadius: theme.radius.lg,
                        overflow: 'hidden',
                        backgroundColor: '#2A2033',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {item.mediaType === 'photo' ? (
                        <Image
                          source={{ uri: item.uri }}
                          accessibilityLabel={t('capsule.media.photo')}
                          style={{ width: '100%', height: '100%' }}
                        />
                      ) : (
                        <>
                          <AppIcon name="play" size="lg" color="#FFFFFF" />
                          <AppText variant="caption" color="#FFFFFF">
                            {t('capsule.media.video')}
                          </AppText>
                        </>
                      )}
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t(
                        'specialMoment.create.removeMedia',
                        { index: index + 1 },
                      )}
                      hitSlop={10}
                      onPress={() =>
                        setMedia(media.filter(own => own.uri !== item.uri))
                      }
                      style={{
                        position: 'absolute',
                        top: -6,
                        right: -6,
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: theme.colors.surface,
                        ...theme.shadows.sm,
                      }}
                    >
                      <AppIcon name="close" size="sm" />
                    </Pressable>
                  </Animated.View>
                ))}
                {media.length < MAX_MOMENT_MEDIA ? (
                  <PressScale
                    onPress={() => {
                      void addMedia();
                    }}
                    style={{
                      width: media.length > 0 ? 112 : 220,
                      height: 132,
                      borderRadius: theme.radius.lg,
                      borderWidth: 2,
                      borderStyle: 'dashed',
                      borderColor: theme.colors.primary,
                      backgroundColor: theme.colors.surface,
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: theme.spacing.sm,
                      gap: theme.spacing.sm,
                    }}
                  >
                    <AppIcon
                      name="plus"
                      size="lg"
                      color={theme.colors.primary}
                    />
                    <AppText variant="caption" align="center">
                      {t('specialMoment.create.addMedia')}
                    </AppText>
                  </PressScale>
                ) : null}
              </ScrollView>
              <AppText variant="caption">
                {t('specialMoment.create.addMediaHint', {
                  count: MAX_MOMENT_MEDIA,
                })}
              </AppText>
            </View>

            <View style={{ gap: theme.spacing.sm }}>
              <AppInput
                label={t('specialMoment.create.titleField')}
                value={title}
                onChangeText={setTitle}
                maxLength={60}
                placeholder={
                  occasion?.label ?? t(`specialMoment.ideas.${category}.one`)
                }
                error={
                  attempted && title.trim() === ''
                    ? t('specialMoment.create.needTitle')
                    : undefined
                }
              />
              {title === '' ? (
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: theme.spacing.sm,
                  }}
                >
                  {TITLE_IDEA_KEYS.map(key => {
                    const idea = t(`specialMoment.ideas.${category}.${key}`);
                    return (
                      <PressScale
                        key={key}
                        onPress={() => setTitle(idea)}
                        style={{
                          minHeight: 36,
                          justifyContent: 'center',
                          paddingHorizontal: theme.spacing.md,
                          borderRadius: theme.radius.pill,
                          backgroundColor: CATEGORY_LOOK[category].sky,
                        }}
                      >
                        <AppText
                          variant="caption"
                          color={CATEGORY_LOOK[category].ink}
                        >
                          {idea}
                        </AppText>
                      </PressScale>
                    );
                  })}
                </View>
              ) : null}
            </View>
            <AppTextArea
              label={t('specialMoment.whatHappened')}
              value={story}
              onChangeText={setStory}
              placeholder={t('specialMoment.notePlaceholder')}
              maxLength={1000}
            />
            <AppDatePicker
              label={t('specialMoment.whenField')}
              value={when}
              maxDate={new Date()}
              onChange={date => {
                setWhen(date);
                setDateTouched(true);
              }}
            />
            <AppInput
              label={t('specialMoment.create.location')}
              value={location}
              onChangeText={changeLocation}
              placeholder={t('specialMoment.create.locationPlaceholder')}
              maxLength={80}
            />
            {pickedPlace ? (
              <AppText variant="caption" color={theme.colors.textSecondary}>
                {t('specialMoment.create.placePin')}
              </AppText>
            ) : searchingPlaces ? (
              <AppText variant="caption" color={theme.colors.textSecondary}>
                {t('specialMoment.create.searchingPlaces')}
              </AppText>
            ) : !pickedPlace &&
              placeHits.length === 0 &&
              searchedFor !== '' &&
              searchedFor === location.trim() ? (
              <AppText variant="caption" color={theme.colors.textSecondary}>
                {t('specialMoment.create.noPlaces')}
              </AppText>
            ) : null}
            {placeHits.length > 0 ? (
              <View style={{ gap: theme.spacing.sm }}>
                {placeHits.map(hit => {
                  const primary =
                    hit.placeName ?? hit.formattedAddress ?? hit.city ?? '';
                  const secondary =
                    hit.formattedAddress && hit.formattedAddress !== primary
                      ? hit.formattedAddress
                      : [hit.city, hit.country]
                          .filter(
                            (value, index, all): value is string =>
                              Boolean(value) && all.indexOf(value) === index,
                          )
                          .join(', ');
                  return (
                    <PressScale
                      key={`${hit.latitude}-${hit.longitude}-${
                        hit.placeName ?? ''
                      }`}
                      accessibilityLabel={primary}
                      onPress={() => choosePlace(hit)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: theme.spacing.md,
                        padding: theme.spacing.lg,
                        borderRadius: theme.radius.lg,
                        backgroundColor: theme.colors.surface,
                        ...theme.shadows.sm,
                      }}
                    >
                      <AppIcon name="pin" color={theme.colors.primary} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText variant="label">{primary}</AppText>
                        {secondary ? (
                          <AppText
                            variant="caption"
                            color={theme.colors.textSecondary}
                          >
                            {secondary}
                          </AppText>
                        ) : null}
                      </View>
                    </PressScale>
                  );
                })}
              </View>
            ) : null}
            <StickerTray selected={stickers} onToggle={toggleSticker} />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <View style={{ paddingHorizontal: theme.spacing.md }}>
              <Animated.View key={template} entering={ZoomIn.duration(280)}>
                {card}
              </Animated.View>
            </View>
            <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
              {MOMENT_TEMPLATES.map(option => {
                const selected = option === template;
                return (
                  <PressScale
                    key={option}
                    accessibilityState={{ selected }}
                    onPress={() => setTemplate(option)}
                    containerStyle={{ flex: 1 }}
                    style={{
                      minHeight: 76,
                      padding: theme.spacing.sm,
                      borderRadius: theme.radius.lg,
                      borderWidth: 2,
                      borderColor: selected
                        ? theme.colors.primary
                        : 'transparent',
                      backgroundColor: theme.colors.surface,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2,
                    }}
                  >
                    <AppText variant="label">
                      {t(`specialMoment.templates.${option}`)}
                    </AppText>
                    <AppText
                      variant="caption"
                      align="center"
                      color={theme.colors.textSecondary}
                    >
                      {t(`specialMoment.templates.${option}Hint`)}
                    </AppText>
                  </PressScale>
                );
              })}
            </View>
            <StickerTray selected={stickers} onToggle={toggleSticker} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <View style={{ paddingHorizontal: theme.spacing.md }}>{card}</View>
            <AppText align="center">
              {t('specialMoment.create.sharedWith', { partner })}
            </AppText>
            {saving && media.length > 0 ? (
              <AppText
                variant="caption"
                align="center"
                accessibilityLiveRegion="polite"
              >
                {t('specialMoment.create.saving', {
                  current: Math.max(1, progress),
                  total: media.length,
                })}
              </AppText>
            ) : null}
          </>
        ) : null}

        {step > 0 ? (
          <AppButton
            label={t(
              step === 3
                ? 'specialMoment.create.save'
                : 'specialMoment.create.next',
            )}
            size="lg"
            loading={saving}
            onPress={() => {
              if (step === 3) {
                void save();
              } else {
                next();
              }
            }}
          />
        ) : null}
      </Animated.View>
    </Screen>
  );
}

function HeaderButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: 'chevronLeft' | 'close';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={{
        width: Dimensions.touchTarget,
        height: Dimensions.touchTarget,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <AppIcon name={icon} size="lg" />
    </Pressable>
  );
}

function StickerTray({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (sticker: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <AppText variant="label">{t('specialMoment.create.stickers')}</AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: theme.spacing.sm }}
      >
        {STICKERS.map(sticker => {
          const active = selected.includes(sticker);
          return (
            <PressScale
              key={sticker}
              accessibilityLabel={t('specialMoment.create.stickerA11y', {
                sticker,
              })}
              accessibilityState={{ selected: active }}
              onPress={() => onToggle(sticker)}
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                borderWidth: 2,
                borderColor: active ? theme.colors.primary : 'transparent',
                backgroundColor: theme.colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText style={{ fontSize: 24, lineHeight: 30 }}>
                {sticker}
              </AppText>
            </PressScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Couple-made occasions stay available next to the six categories. */
function OwnOccasions({
  occasions,
  onPick,
  onError,
}: {
  occasions: CustomOccasionView[];
  onPick: (occasion: CustomOccasionView) => void;
  onError: (error: unknown) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [emoji, setEmoji] = useState<string>(EMOJI_CHOICES[0]);
  const [label, setLabel] = useState('');

  const add = useMutation({
    mutationFn: createCustomOccasion,
    onSuccess: view => {
      queryClient.setQueryData(momentsKeys.view, view);
      setAdding(false);
      setLabel('');
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: deleteCustomOccasion,
    onSuccess: view => queryClient.setQueryData(momentsKeys.view, view),
    onError,
  });

  const confirmRemove = async (occasion: CustomOccasionView) => {
    if (
      await confirm({
        title: t('specialMoment.deleteOccasion'),
        message: t('specialMoment.deleteOccasionMessage'),
        confirmLabel: t('specialMoment.deleteOccasion'),
        destructive: true,
      })
    ) {
      remove.mutate(occasion.id);
    }
  };

  const chip = {
    minHeight: Dimensions.touchTarget,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  return (
    <View style={{ gap: theme.spacing.md }}>
      <AppText variant="label">
        {t('specialMoment.create.ownOccasions')}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {occasions.map(occasion => (
          <View
            key={occasion.id}
            style={{ flexDirection: 'row', alignItems: 'center' }}
          >
            <PressScale onPress={() => onPick(occasion)} style={chip}>
              <AppText variant="label">
                {`${occasion.emoji}  ${occasion.label}`}
              </AppText>
            </PressScale>
            {occasion.mine ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('specialMoment.deleteOccasion')}: ${
                  occasion.label
                }`}
                disabled={remove.isPending}
                onPress={() => {
                  void confirmRemove(occasion);
                }}
                style={{
                  width: 36,
                  height: Dimensions.touchTarget,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppIcon name="trash" size="sm" />
              </Pressable>
            ) : null}
          </View>
        ))}
        <PressScale onPress={() => setAdding(current => !current)} style={chip}>
          <AppText variant="label" color={theme.colors.primary}>
            {`+ ${t('specialMoment.createOccasion')}`}
          </AppText>
        </PressScale>
      </View>
      {adding ? (
        <SoftCard>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.spacing.xs,
            }}
          >
            {EMOJI_CHOICES.map(option => (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={option}
                accessibilityState={{ selected: option === emoji }}
                onPress={() => setEmoji(option)}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  borderWidth: 2,
                  borderColor:
                    option === emoji ? theme.colors.primary : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppText>{option}</AppText>
              </Pressable>
            ))}
          </View>
          <AppInput
            label={t('specialMoment.occasionNameField')}
            value={label}
            onChangeText={setLabel}
            maxLength={40}
          />
          <AppButton
            label={t('specialMoment.createOccasion')}
            loading={add.isPending}
            disabled={label.trim() === ''}
            onPress={() => add.mutate({ emoji, label: label.trim() })}
          />
        </SoftCard>
      ) : null}
    </View>
  );
}
