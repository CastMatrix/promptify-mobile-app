import { useEffect, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInRight } from 'react-native-reanimated';

import {
  AppButton,
  AppCalendar,
  AppIcon,
  AppInput,
  AppText,
  AppTextArea,
  useToast,
} from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { uploadSnapPhoto } from '../../api/coupleApi';
import { searchMapPlaces } from '../../api/memoryMapApi';
import { createWish, updateWish } from '../../api/wishlistApi';
import type { PlaceHit } from '../../model/memoryMap';
import { pickPhoto, type PickedPhoto } from '../../../vinyl/media/pickPhoto';
import {
  WISH_CATEGORIES,
  WISH_OWNERSHIPS,
  WISH_PRIORITIES,
  WISH_VISIBILITIES,
  type WishCategory,
  type WishOwnership,
  type WishPriority,
  type WishView,
  type WishVisibility,
  type WishlistView,
} from '../../model/wishlist';
import { QaBackdrop } from '../QaBackdrop';
import { HAND_BOLD } from '../moments/momentUi';
import { PressScale } from '../moments/motion';
import { DreamCategoryArt } from './DreamCategoryArt';
import {
  CATEGORY_TINT,
  DREAM_IDEA_KEYS,
  parseYmd,
  wishlistErrorText,
  ymd,
} from './wishlistUi';

const TOTAL_STEPS = 3;
const MAX_PHOTOS = 6;

export function AddDreamComposer({
  visible,
  wish,
  initialCategory,
  onClose,
  onSaved,
}: {
  visible: boolean;
  wish?: WishView | null;
  initialCategory?: WishCategory | null;
  onClose: () => void;
  onSaved: (view: WishlistView) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const editing = Boolean(wish);

  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<WishCategory>('experiences');
  const [ownership, setOwnership] = useState<WishOwnership>('both');
  const [visibility, setVisibility] = useState<WishVisibility>('shared');
  const [priority, setPriority] = useState<WishPriority>('soon');
  const [location, setLocation] = useState('');
  const [pickedPlace, setPickedPlace] = useState<PlaceHit | null>(null);
  const [placeHits, setPlaceHits] = useState<PlaceHit[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [searchedFor, setSearchedFor] = useState('');
  const [note, setNote] = useState('');
  const [budget, setBudget] = useState('');
  const [target, setTarget] = useState<Date | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [saving, setSaving] = useState(false);
  const placeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const placeRun = useRef(0);

  useEffect(() => {
    return () => {
      if (placeTimer.current) {
        clearTimeout(placeTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setStep(wish || initialCategory ? 1 : 0);
    setTitle(wish?.title ?? '');
    setDescription(wish?.description ?? '');
    setCategory(wish?.category ?? initialCategory ?? 'experiences');
    setOwnership(wish?.ownership ?? 'both');
    setVisibility(wish?.visibility ?? 'shared');
    setPriority(wish?.priority ?? 'soon');
    setLocation(wish?.location ?? '');
    setPickedPlace(null);
    setPlaceHits([]);
    setSearchingPlaces(false);
    setSearchedFor('');
    setNote(wish?.personalNote ?? '');
    setBudget(
      wish?.estimatedBudget !== null && wish?.estimatedBudget !== undefined
        ? String(wish.estimatedBudget)
        : '',
    );
    setTarget(wish?.targetDate ? parseYmd(wish.targetDate) : null);
    setCalendarOpen(false);
    setMoreOpen(Boolean(wish?.estimatedBudget || wish?.personalNote));
    setPhotos([]);
  }, [initialCategory, visible, wish]);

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
    const label =
      hit.placeName ?? hit.formattedAddress ?? hit.city ?? location.trim();
    setLocation(label);
    setPickedPlace(hit);
    setPlaceHits([]);
    setSearchingPlaces(false);
  };

  const addPhoto = async () => {
    if (photos.length >= MAX_PHOTOS) {
      return;
    }
    try {
      const picked = await pickPhoto();
      if (picked) {
        setPhotos(current => [...current, picked].slice(0, MAX_PHOTOS));
      }
    } catch (error) {
      toast.show(wishlistErrorText(error, t('errors.generic')));
    }
  };

  const next = () => {
    if (step === 1 && title.trim().length === 0) {
      toast.show(t('wishlist.titleRequired'));
      return;
    }
    setStep(current => Math.min(TOTAL_STEPS - 1, current + 1));
  };

  const back = () => {
    if (step > 0) {
      setStep(current => current - 1);
    } else {
      onClose();
    }
  };

  const save = async () => {
    if (title.trim().length === 0) {
      toast.show(t('wishlist.titleRequired'));
      return;
    }
    setSaving(true);
    try {
      const budgetValue = budget.trim() ? Number(budget.trim()) : null;
      const estimatedBudget =
        budgetValue !== null && Number.isInteger(budgetValue)
          ? budgetValue
          : null;
      if (editing && wish) {
        const nextView = await updateWish(wish.id, {
          title: title.trim(),
          description: description.trim(),
          category,
          ownership,
          visibility,
          priority,
          location: location.trim(),
          personalNote: note.trim(),
          estimatedBudget,
          currency: estimatedBudget !== null ? wish.currency ?? 'INR' : null,
          targetDate: target ? ymd(target) : '',
        });
        onSaved(nextView);
        return;
      }
      const mediaKeys: string[] = [];
      for (const photo of photos) {
        mediaKeys.push(
          await uploadSnapPhoto({
            fileUri: photo.uri,
            contentType: photo.contentType,
          }),
        );
      }
      const nextView = await createWish({
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        ownership,
        visibility,
        priority,
        location: location.trim() || undefined,
        personalNote: note.trim() || undefined,
        estimatedBudget: estimatedBudget ?? undefined,
        currency: estimatedBudget !== null ? 'INR' : undefined,
        targetDate: target ? ymd(target) : undefined,
        coverKey: mediaKeys[0],
        mediaKeys: mediaKeys.slice(1),
      });
      onSaved(nextView);
    } catch (error) {
      toast.show(wishlistErrorText(error, t('wishlist.networkError')));
    } finally {
      setSaving(false);
    }
  };

  const coverUri = photos[0]?.uri ?? wish?.coverUrl ?? null;
  const look = CATEGORY_TINT[category];
  const savedPhotos = [wish?.coverUrl, ...(wish?.mediaUrls ?? [])].filter(
    (url): url is string => Boolean(url),
  );
  const stepTitle =
    step === 0
      ? t('wishlist.composer.stepCategory')
      : step === 1
      ? editing
        ? t('wishlist.editTitle')
        : t('wishlist.composer.stepPicture')
      : t('wishlist.composer.stepReal');

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={back}>
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <QaBackdrop />
        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {/* Top bar with back, animated progress pills, and close */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.sm,
              }}
            >
              <PressScale
                accessibilityLabel={t('common.goBack')}
                onPress={back}
                style={{
                  width: 40,
                  height: 40,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppIcon name="chevronLeft" color={theme.colors.text} />
              </PressScale>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {[0, 1, 2].map(index => (
                  <View
                    key={index}
                    style={{
                      width: index === step ? 28 : 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor:
                        index <= step
                          ? theme.colors.primary
                          : theme.colors.border,
                    }}
                  />
                ))}
              </View>
              <PressScale
                accessibilityLabel={t('common.close')}
                onPress={onClose}
                style={{
                  width: 40,
                  height: 40,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppIcon name="close" size="sm" color={theme.colors.text} />
              </PressScale>
            </View>

            <ScrollView
              key={step}
              contentContainerStyle={{
                paddingHorizontal: theme.spacing.lg,
                paddingBottom: 36,
                gap: theme.spacing.lg,
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Animated.View
                entering={FadeInRight.duration(220)}
                style={{ gap: theme.spacing.lg }}
              >
                <AppText variant="headline">{stepTitle}</AppText>

                {step === 0 ? (
                  <View style={{ gap: theme.spacing.md }}>
                    <AppText color={theme.colors.textSecondary}>
                      {t('wishlist.composerSubtitle')}
                    </AppText>
                    <View
                      style={{
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        gap: theme.spacing.md,
                      }}
                    >
                      {WISH_CATEGORIES.map(option => {
                        const selected = option === category;
                        const itemLook = CATEGORY_TINT[option];
                        return (
                          <PressScale
                            key={option}
                            accessibilityState={{ selected }}
                            onPress={() => {
                              setCategory(option);
                              setStep(1);
                            }}
                            containerStyle={{ width: '47%' }}
                            style={{
                              borderRadius: theme.radius.xl,
                              overflow: 'hidden',
                              backgroundColor:
                                theme.mode === 'dark'
                                  ? itemLook.dark
                                  : itemLook.light,
                              borderWidth: 2,
                              borderColor: selected
                                ? theme.colors.primary
                                : 'transparent',
                              ...theme.shadows.md,
                            }}
                          >
                            <DreamCategoryArt category={option} height={112} />
                            <View style={{ padding: theme.spacing.md, gap: 2 }}>
                              <AppText
                                variant="label"
                                color={
                                  theme.mode === 'dark'
                                    ? theme.colors.text
                                    : itemLook.ink
                                }
                              >
                                {`${itemLook.emoji} ${t(
                                  `wishlist.categories.${option}`,
                                )}`}
                              </AppText>
                            </View>
                          </PressScale>
                        );
                      })}
                    </View>
                  </View>
                ) : null}

                {step === 1 ? (
                  <>
                    {/* Photo mood-board strip */}
                    {!editing ? (
                      <View style={{ gap: theme.spacing.xs }}>
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={{ gap: theme.spacing.sm }}
                        >
                          {photos.map((photo, index) => (
                            <View
                              key={`${photo.uri}-${index}`}
                              style={{ position: 'relative' }}
                            >
                              <Image
                                source={{ uri: photo.uri }}
                                style={{
                                  width: 104,
                                  height: 104,
                                  borderRadius: theme.radius.lg,
                                }}
                              />
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={t('wishlist.removePhoto')}
                                onPress={() =>
                                  setPhotos(current =>
                                    current.filter((_, idx) => idx !== index),
                                  )
                                }
                                style={{
                                  position: 'absolute',
                                  top: 6,
                                  right: 6,
                                  width: 24,
                                  height: 24,
                                  borderRadius: 12,
                                  backgroundColor: 'rgba(0,0,0,0.6)',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <AppIcon
                                  name="close"
                                  size="sm"
                                  color="#FFFFFF"
                                />
                              </Pressable>
                            </View>
                          ))}
                          {photos.length < MAX_PHOTOS ? (
                            <PressScale
                              accessibilityLabel={t('wishlist.addPhoto')}
                              onPress={() => {
                                void addPhoto();
                              }}
                              style={{
                                width: photos.length === 0 ? 180 : 104,
                                height: 104,
                                borderRadius: theme.radius.lg,
                                borderWidth: 1.5,
                                borderStyle: 'dashed',
                                borderColor: theme.colors.primary,
                                backgroundColor: theme.colors.surface,
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 4,
                                paddingHorizontal: theme.spacing.sm,
                              }}
                            >
                              <AppIcon
                                name="plus"
                                color={theme.colors.primary}
                              />
                              <AppText
                                variant="caption"
                                align="center"
                                color={theme.colors.textSecondary}
                              >
                                {t('wishlist.addPhoto')}
                              </AppText>
                            </PressScale>
                          ) : null}
                        </ScrollView>
                      </View>
                    ) : null}

                    {editing && savedPhotos.length > 0 ? (
                      <View style={{ gap: theme.spacing.sm }}>
                        <View
                          style={{
                            flexDirection: 'row',
                            flexWrap: 'wrap',
                            gap: theme.spacing.sm,
                          }}
                        >
                          {savedPhotos.map(url => (
                            <Image
                              key={url}
                              source={{ uri: url }}
                              style={{
                                width: 88,
                                height: 88,
                                borderRadius: theme.radius.lg,
                              }}
                            />
                          ))}
                        </View>
                        <AppText
                          variant="caption"
                          color={theme.colors.textSecondary}
                        >
                          {t('wishlist.photosLocked')}
                        </AppText>
                      </View>
                    ) : null}

                    {/* Title + one-tap inspiration chips */}
                    <View style={{ gap: theme.spacing.sm }}>
                      <AppInput
                        label={t('common.title')}
                        value={title}
                        onChangeText={setTitle}
                        placeholder={t('wishlist.titlePlaceholder')}
                        maxLength={120}
                      />
                      {title.trim() === '' ? (
                        <View
                          style={{
                            flexDirection: 'row',
                            flexWrap: 'wrap',
                            gap: theme.spacing.xs,
                          }}
                        >
                          {DREAM_IDEA_KEYS.map(key =>
                            t(`wishlist.ideas.${category}.${key}`),
                          ).map(idea => (
                            <PressScale
                              key={idea}
                              onPress={() => setTitle(idea)}
                              style={{
                                paddingHorizontal: theme.spacing.md,
                                paddingVertical: 8,
                                borderRadius: theme.radius.pill,
                                backgroundColor:
                                  theme.mode === 'dark'
                                    ? look.dark
                                    : look.light,
                              }}
                            >
                              <AppText
                                variant="caption"
                                color={
                                  theme.mode === 'dark'
                                    ? theme.colors.text
                                    : look.ink
                                }
                              >
                                {idea}
                              </AppText>
                            </PressScale>
                          ))}
                        </View>
                      ) : null}
                    </View>

                    <AppTextArea
                      label={t('wishlist.description')}
                      value={description}
                      onChangeText={setDescription}
                      placeholder={t('wishlist.descriptionPlaceholder')}
                      maxLength={500}
                    />

                    {/* Visual Who & How soon pills */}
                    <PillRow
                      label={t('wishlist.sectionOwnership')}
                      hint={t(`wishlist.ownershipHint.${ownership}`)}
                      options={WISH_OWNERSHIPS.map(value => ({
                        value,
                        label: t(`wishlist.ownership.${value}`),
                      }))}
                      selected={ownership}
                      onSelect={setOwnership}
                    />

                    <PillRow
                      label={t('wishlist.sectionPriority')}
                      options={WISH_PRIORITIES.map(value => ({
                        value,
                        label: t(`wishlist.priorities.${value}`),
                      }))}
                      selected={priority}
                      onSelect={setPriority}
                    />

                    <AppButton
                      label={t('wishlist.composer.next')}
                      onPress={next}
                    />
                  </>
                ) : null}

                {step === 2 ? (
                  <>
                    {/* Live Dream Postcard Preview */}
                    <View
                      style={{
                        borderRadius: 20,
                        overflow: 'hidden',
                        backgroundColor: theme.colors.surface,
                        ...theme.shadows.lg,
                      }}
                    >
                      {coverUri ? (
                        <Image
                          source={{ uri: coverUri }}
                          style={{ width: '100%', height: 168 }}
                        />
                      ) : (
                        <DreamCategoryArt category={category} height={132} />
                      )}
                      <View style={{ padding: theme.spacing.lg, gap: 4 }}>
                        <AppText
                          variant="caption"
                          color={
                            theme.mode === 'dark'
                              ? theme.colors.textSecondary
                              : look.ink
                          }
                        >
                          {`${look.emoji} ${t(
                            `wishlist.categories.${category}`,
                          )} · ${t(`wishlist.ownership.${ownership}`)}`}
                        </AppText>
                        <AppText
                          style={{
                            fontFamily: HAND_BOLD,
                            fontWeight: 'normal',
                            fontSize: 30,
                            lineHeight: 34,
                          }}
                        >
                          {title.trim() || t('wishlist.titlePlaceholder')}
                        </AppText>
                        {[location.trim(), target ? ymd(target) : ''].filter(
                          Boolean,
                        ).length > 0 ? (
                          <AppText
                            variant="caption"
                            color={theme.colors.textSecondary}
                          >
                            {[location.trim(), target ? ymd(target) : '']
                              .filter(Boolean)
                              .join(' · ')}
                          </AppText>
                        ) : null}
                      </View>
                    </View>

                    <View style={{ gap: theme.spacing.xs }}>
                      <AppInput
                        label={t('wishlist.location')}
                        value={location}
                        onChangeText={changeLocation}
                        placeholder={t('wishlist.locationPlaceholder')}
                        maxLength={100}
                      />
                      {searchingPlaces ? (
                        <AppText
                          variant="caption"
                          color={theme.colors.textSecondary}
                        >
                          {t('specialMoment.create.searchingPlaces')}
                        </AppText>
                      ) : !pickedPlace &&
                        placeHits.length === 0 &&
                        searchedFor !== '' &&
                        searchedFor === location.trim() ? (
                        <AppText
                          variant="caption"
                          color={theme.colors.textSecondary}
                        >
                          {t('specialMoment.create.noPlaces')}
                        </AppText>
                      ) : null}
                      {placeHits.length > 0 ? (
                        <View style={{ gap: theme.spacing.xs }}>
                          {placeHits.map(hit => {
                            const primary =
                              hit.placeName ??
                              hit.formattedAddress ??
                              hit.city ??
                              '';
                            const secondary =
                              hit.formattedAddress &&
                              hit.formattedAddress !== primary
                                ? hit.formattedAddress
                                : [hit.city, hit.country]
                                    .filter(
                                      (value, index, all): value is string =>
                                        Boolean(value) &&
                                        all.indexOf(value) === index,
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
                                  gap: theme.spacing.sm,
                                  paddingHorizontal: theme.spacing.md,
                                  paddingVertical: theme.spacing.sm,
                                  borderRadius: theme.radius.lg,
                                  backgroundColor: theme.colors.surface,
                                  borderWidth: 1,
                                  borderColor: theme.colors.border,
                                }}
                              >
                                <AppIcon
                                  name="pin"
                                  size="sm"
                                  color={theme.colors.primary}
                                />
                                <View style={{ flex: 1, gap: 2 }}>
                                  <AppText variant="label" numberOfLines={1}>
                                    {primary}
                                  </AppText>
                                  {secondary ? (
                                    <AppText
                                      variant="caption"
                                      color={theme.colors.textSecondary}
                                      numberOfLines={1}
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
                    </View>

                    <View style={{ gap: theme.spacing.xs }}>
                      <AppText variant="label">
                        {t('wishlist.targetDate')}
                      </AppText>
                      <View
                        style={{
                          flexDirection: 'row',
                          gap: theme.spacing.sm,
                          flexWrap: 'wrap',
                        }}
                      >
                        <AppButton
                          label={
                            target ? ymd(target) : t('wishlist.chooseDate')
                          }
                          variant="outline"
                          fullWidth={false}
                          onPress={() => setCalendarOpen(open => !open)}
                        />
                        {target ? (
                          <AppButton
                            label={t('wishlist.clearDate')}
                            variant="ghost"
                            fullWidth={false}
                            onPress={() => setTarget(null)}
                          />
                        ) : null}
                      </View>
                      {calendarOpen ? (
                        <AppCalendar
                          value={target ?? new Date()}
                          onChange={date => {
                            setTarget(date);
                            setCalendarOpen(false);
                          }}
                        />
                      ) : null}
                    </View>

                    <PillRow
                      label={t('wishlist.sectionVisibility')}
                      hint={t(`wishlist.visibilityHint.${visibility}`)}
                      options={WISH_VISIBILITIES.map(value => ({
                        value,
                        label: t(`wishlist.visibility.${value}`),
                      }))}
                      selected={visibility}
                      onSelect={setVisibility}
                    />

                    {/* Optional budget & personal note tucked neatly away */}
                    <PressScale
                      onPress={() => setMoreOpen(open => !open)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingVertical: theme.spacing.sm,
                      }}
                    >
                      <AppText variant="label" color={theme.colors.primary}>
                        {moreOpen
                          ? t('wishlist.composer.less')
                          : t('wishlist.composer.more')}
                      </AppText>
                    </PressScale>

                    {moreOpen ? (
                      <View style={{ gap: theme.spacing.md }}>
                        <AppInput
                          label={t('wishlist.budget')}
                          value={budget}
                          onChangeText={setBudget}
                          placeholder={t('wishlist.budgetPlaceholder')}
                          keyboardType="number-pad"
                          maxLength={10}
                        />
                        <AppTextArea
                          label={t('wishlist.personalNote')}
                          value={note}
                          onChangeText={setNote}
                          placeholder={t('wishlist.personalNotePlaceholder')}
                          maxLength={500}
                        />
                      </View>
                    ) : null}

                    <AppButton
                      label={
                        saving
                          ? t('wishlist.saving')
                          : editing
                          ? t('common.save')
                          : `${t('wishlist.saveDream')} ✨`
                      }
                      loading={saving}
                      onPress={() => {
                        void save();
                      }}
                    />
                  </>
                ) : null}
              </Animated.View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function PillRow<T extends string>({
  label,
  hint,
  options,
  selected,
  onSelect,
}: {
  label: string;
  hint?: string;
  options: { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <AppText variant="label">{label}</AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {options.map(option => {
          const active = option.value === selected;
          return (
            <PressScale
              key={option.value}
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(option.value)}
              style={{
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: 10,
                borderRadius: theme.radius.pill,
                backgroundColor: active
                  ? theme.colors.primary
                  : theme.colors.surface,
                borderWidth: 1,
                borderColor: active
                  ? theme.colors.primary
                  : theme.colors.border,
              }}
            >
              <AppText
                variant="label"
                color={active ? theme.colors.onPrimary : theme.colors.text}
              >
                {option.label}
              </AppText>
            </PressScale>
          );
        })}
      </View>
      {hint ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}
