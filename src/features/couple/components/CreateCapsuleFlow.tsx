import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Image, Pressable, ScrollView, View } from 'react-native';
import LottieView from 'lottie-react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  AppButton,
  AppIcon,
  AppInput,
  AppText,
  AppTextArea,
  Screen,
  useToast,
} from '../../../design-system/components';
import type { IconName } from '../../../design-system/components/AppIcon';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { Dimensions as UiDimensions } from '../../../design-system/tokens/dimensions';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { formatNumber } from '../../../localization/formatting';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import { createCapsule } from '../api/capsuleApi';
import { uploadMedia } from '../../vinyl/api/vinylApi';
import { pickPhoto, type PickedPhoto } from '../../vinyl/media/pickPhoto';
import { pickVideo, type PickedVideo } from '../../vinyl/media/pickVideo';
import type { CapsuleMediaType, CapsulesView } from '../model/capsule';
import { capsuleKeys } from '../hooks/useCapsules';
import { QaBackdrop } from './QaBackdrop';

const EMAIL_SEAL = require('../assets/lottie/email-seal.json');

type OccasionId =
  | 'anniversary'
  | 'birthday'
  | 'newYear'
  | 'nextVisit'
  | 'custom';

const OCCASIONS: {
  id: OccasionId;
  labelKey: string;
  icon: IconName;
}[] = [
  {
    id: 'anniversary',
    labelKey: 'capsule.occasions.anniversary',
    icon: 'today',
  },
  { id: 'birthday', labelKey: 'capsule.occasions.birthday', icon: 'cake' },
  { id: 'newYear', labelKey: 'capsule.occasions.newYear', icon: 'spark' },
  { id: 'nextVisit', labelKey: 'capsule.occasions.nextVisit', icon: 'pin' },
  { id: 'custom', labelKey: 'capsule.pickDate', icon: 'calendar' },
];

const MEDIA: { id: CapsuleMediaType; icon: IconName }[] = [
  { id: 'letter', icon: 'mail' },
  { id: 'photo', icon: 'today' },
  { id: 'video', icon: 'play' },
];

const TITLE_IDEAS: Record<OccasionId, string[]> = {
  anniversary: [
    'capsule.titleIdeas.anniversary',
    'capsule.titleIdeas.remember',
    'capsule.titleIdeas.futureSelf',
  ],
  birthday: [
    'capsule.titleIdeas.birthday',
    'capsule.titleIdeas.remember',
    'capsule.titleIdeas.futureSelf',
  ],
  newYear: [
    'capsule.titleIdeas.newYear',
    'capsule.titleIdeas.futureSelf',
    'capsule.titleIdeas.remember',
  ],
  nextVisit: [
    'capsule.titleIdeas.meetAgain',
    'capsule.titleIdeas.remember',
    'capsule.titleIdeas.futureSelf',
  ],
  custom: [
    'capsule.titleIdeas.futureSelf',
    'capsule.titleIdeas.anniversary',
    'capsule.titleIdeas.remember',
    'capsule.titleIdeas.meetAgain',
  ],
};

function mediaLabel(t: TFunction, kind: CapsuleMediaType): string {
  return t(`capsule.media.${kind}`);
}

function formatDay(when: Date, language: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(
    when,
  );
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function calendarCells(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < first.getDay(); i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

function eveningUnlock(day: Date): Date {
  const at = new Date(day);
  at.setHours(20, 0, 0, 0);
  if (at.getTime() <= Date.now()) {
    at.setDate(at.getDate() + 1);
  }
  return at;
}

function upcomingNewYear(now = new Date()): Date {
  const thisYear = new Date(now.getFullYear(), 0, 1);
  if (eveningUnlock(thisYear).getTime() > now.getTime()) {
    return thisYear;
  }
  return new Date(now.getFullYear() + 1, 0, 1);
}

function errorText(error: unknown): string {
  return error instanceof AppError
    ? toUserMessage(error)
    : 'Could not reach the server. Try again.';
}

function countdownParts(target: Date, nowMs: number) {
  const remain = Math.max(0, target.getTime() - nowMs);
  const totalSeconds = Math.floor(remain / 1000);
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function CreateCapsuleFlow({
  partner,
  onClose,
}: {
  partner: string;
  onClose: () => void;
}) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const reducedMotion = useReducedMotion();

  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [occasion, setOccasion] = useState<OccasionId | null>(null);
  const [unlockDay, setUnlockDay] = useState<Date | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [calCursor, setCalCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [media, setMedia] = useState<CapsuleMediaType>('letter');
  const [picked, setPicked] = useState<PickedPhoto | null>(null);
  const [pickedVideo, setPickedVideo] = useState<PickedVideo | null>(null);
  const [uploading, setUploading] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [created, setCreated] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const createMutation = useMutation({
    mutationFn: createCapsule,
    onSuccess: (view: CapsulesView) => {
      queryClient.setQueryData(capsuleKeys.view, view);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: capsuleKeys.view });
    },
  });

  const unlockAt = unlockDay ? eveningUnlock(unlockDay) : null;
  const busy = createMutation.isPending || uploading;
  const titleError =
    attempted && title.trim().length === 0 ? t('capsule.needTitle') : undefined;
  const dateError = attempted && !unlockDay ? t('capsule.needDate') : undefined;
  const noteError =
    attempted && media === 'letter' && note.trim().length === 0
      ? t('capsule.needNote')
      : undefined;
  const photoError =
    attempted && media === 'photo' && !picked
      ? t('capsule.needPhoto')
      : undefined;
  const videoError =
    attempted && media === 'video' && !pickedVideo
      ? t('capsule.needVideo')
      : undefined;
  const canCreate =
    !busy &&
    title.trim().length > 0 &&
    unlockDay !== null &&
    (media === 'letter'
      ? note.trim().length > 0
      : media === 'photo'
      ? picked !== null
      : pickedVideo !== null);

  const ideas = TITLE_IDEAS[occasion ?? 'custom'].map(key => t(key));
  const placeholder = ideas[0] ?? t('capsule.titlePlaceholder');

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (!created) {
          onClose();
        }
        return true;
      },
    );
    return () => subscription.remove();
  }, [created, onClose]);

  const countdown = useMemo(
    () => (unlockAt ? countdownParts(unlockAt, nowMs) : null),
    [nowMs, unlockAt],
  );

  const chooseOccasion = (id: OccasionId) => {
    setOccasion(id);
    if (id === 'newYear') {
      const day = upcomingNewYear();
      setUnlockDay(day);
      setShowCalendar(false);
      setCalCursor({ year: day.getFullYear(), month: day.getMonth() });
      return;
    }
    setShowCalendar(true);
  };

  const pickAndRemember = async () => {
    try {
      const next = await pickPhoto();
      if (next) {
        setPicked(next);
      }
    } catch (error) {
      toast.show(errorText(error));
    }
  };

  const pickVideoAndRemember = async () => {
    try {
      const next = await pickVideo();
      if (next) {
        setPickedVideo(next);
      }
    } catch (error) {
      toast.show(errorText(error));
    }
  };

  const finishCreated = () => {
    toast.show(t('capsule.sealedToast'));
    onClose();
  };

  const sealCapsule = async () => {
    setAttempted(true);
    if (!canCreate || !unlockAt) {
      return;
    }
    setUploading(true);
    try {
      let mediaKey: string | undefined;
      if (media === 'photo' && picked) {
        mediaKey = await uploadMedia({
          purpose: 'reveal-photo',
          fileUri: picked.uri,
          contentType: picked.contentType,
        });
      }
      if (media === 'video' && pickedVideo) {
        mediaKey = await uploadMedia({
          purpose: 'capsule-video',
          fileUri: pickedVideo.uri,
          contentType: pickedVideo.contentType,
        });
      }
      await createMutation.mutateAsync({
        title: title.trim(),
        body: note.trim().length > 0 ? note.trim() : undefined,
        mediaType: media,
        mediaKey,
        unlockAt: unlockAt.toISOString(),
      });
      if (reducedMotion) {
        finishCreated();
        return;
      }
      setCreated(true);
    } catch (error) {
      toast.show(errorText(error));
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    if (!created || reducedMotion) {
      return;
    }
    const timer = setTimeout(() => {
      finishCreated();
    }, 2800);
    return () => clearTimeout(timer);
    // finishCreated closes the flow after the seal animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [created, reducedMotion]);

  if (created) {
    return (
      <Screen
        scroll={false}
        edges={['top', 'left', 'right', 'bottom']}
        backdrop={<QaBackdrop />}
        style={{ flex: 1, justifyContent: 'center' }}
      >
        <View style={{ alignItems: 'center', gap: theme.spacing.lg }}>
          <LottieView
            source={EMAIL_SEAL}
            autoPlay
            loop={false}
            onAnimationFinish={finishCreated}
            style={{ width: 180, height: 180 }}
          />
          <AppText variant="title">{t('capsule.createdTitle')}</AppText>
          <AppText color={theme.colors.textSecondary} align="center">
            {t('capsule.createdBody')}
          </AppText>
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      scroll={false}
      edges={['top', 'left', 'right', 'bottom']}
      backdrop={<QaBackdrop />}
      style={{ flex: 1 }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
        }}
      >
        <AppText variant="title" style={{ flex: 1 }}>
          {t('capsule.createTitle')}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          style={{
            minWidth: UiDimensions.touchTarget,
            minHeight: UiDimensions.touchTarget,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppIcon name="close" size="lg" color={theme.colors.text} />
        </Pressable>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          gap: theme.spacing.lg,
          paddingBottom: theme.spacing.xl,
        }}
      >
        <AppInput
          label={t('capsule.nameLabel')}
          value={title}
          onChangeText={setTitle}
          placeholder={placeholder}
          error={titleError}
        />
        <View style={{ gap: theme.spacing.sm }}>
          <AppText variant="label">{t('capsule.suggestedTitles')}</AppText>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.spacing.sm,
            }}
          >
            {ideas.map(idea => (
              <Pressable
                key={idea}
                accessibilityRole="button"
                onPress={() => setTitle(idea)}
                style={{
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: theme.spacing.sm,
                  borderRadius: theme.radius.lg,
                  backgroundColor:
                    title === idea
                      ? theme.colors.primary
                      : theme.colors.surface,
                }}
              >
                <AppText
                  variant="caption"
                  color={
                    title === idea ? theme.colors.onPrimary : theme.colors.text
                  }
                >
                  {idea}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ gap: theme.spacing.sm }}>
          <AppText variant="label">{t('capsule.unlockOccasion')}</AppText>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.spacing.sm,
              paddingHorizontal: theme.spacing.sm,
              paddingVertical: theme.spacing.xs,
              overflow: 'visible',
            }}
          >
            {OCCASIONS.map(option => (
              <OccasionCard
                key={option.id}
                label={t(option.labelKey)}
                icon={option.icon}
                selected={occasion === option.id}
                onPress={() => chooseOccasion(option.id)}
              />
            ))}
          </View>
          {dateError ? (
            <AppText variant="caption" color={theme.colors.error}>
              {dateError}
            </AppText>
          ) : null}
        </View>

        {occasion === 'newYear' && unlockDay ? (
          <AppText color={theme.colors.textSecondary}>
            {t('capsule.newYearAuto')}
          </AppText>
        ) : null}
        {occasion === 'anniversary' ? (
          <AppText color={theme.colors.textSecondary}>
            {t('capsule.pickAnniversary')}
          </AppText>
        ) : null}
        {occasion === 'birthday' ? (
          <AppText color={theme.colors.textSecondary}>
            {t('capsule.pickBirthday')}
          </AppText>
        ) : null}
        {occasion === 'nextVisit' ? (
          <AppText color={theme.colors.textSecondary}>
            {t('capsule.pickVisit')}
          </AppText>
        ) : null}

        {showCalendar ? (
          <CapsuleCalendar
            cursor={calCursor}
            selected={unlockDay}
            language={i18n.language}
            onCursorChange={setCalCursor}
            onPick={day => {
              setUnlockDay(day);
              setShowCalendar(false);
            }}
          />
        ) : null}

        {unlockAt && countdown ? (
          <View
            style={{
              padding: theme.spacing.lg,
              borderRadius: theme.radius.lg,
              backgroundColor: theme.colors.surface,
              gap: theme.spacing.xs,
            }}
          >
            <AppText variant="label">
              {t('capsule.unlocksOn', {
                date: formatDay(unlockAt, i18n.language),
              })}
            </AppText>
            <AppText variant="title">
              {t('capsule.countdown', {
                days: formatNumber(countdown.days),
                hours: formatNumber(countdown.hours),
                minutes: formatNumber(countdown.minutes),
                seconds: formatNumber(countdown.seconds),
              })}
            </AppText>
          </View>
        ) : null}

        <View style={{ gap: theme.spacing.sm }}>
          <AppText variant="label">{t('capsule.mediaHeading')}</AppText>
          <View
            style={{
              flexDirection: 'row',
              gap: theme.spacing.sm,
              paddingHorizontal: theme.spacing.sm,
              paddingVertical: theme.spacing.xs,
              overflow: 'visible',
            }}
          >
            {MEDIA.map(option => (
              <OccasionCard
                key={option.id}
                label={mediaLabel(t, option.id)}
                icon={option.icon}
                selected={media === option.id}
                onPress={() => setMedia(option.id)}
              />
            ))}
          </View>
        </View>

        {media === 'letter' ? (
          <AppTextArea
            label={t('common.note')}
            value={note}
            onChangeText={setNote}
            placeholder={t('capsule.letterHint')}
            error={noteError}
          />
        ) : null}

        {media === 'photo' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              picked ? t('capsule.changePhoto') : t('capsule.pickPhoto')
            }
            disabled={uploading}
            onPress={() => {
              void pickAndRemember();
            }}
            style={{
              minHeight: 180,
              borderRadius: theme.radius.lg,
              borderWidth: 1,
              borderColor: photoError
                ? theme.colors.error
                : theme.colors.border,
              backgroundColor: theme.colors.surface,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.spacing.sm,
            }}
          >
            {picked ? (
              <Image
                source={{ uri: picked.uri }}
                accessibilityLabel={t('capsule.media.photo')}
                style={{ width: '100%', height: 180 }}
              />
            ) : (
              <>
                <AppIcon name="today" size="lg" color={theme.colors.primary} />
                <AppText variant="label">{t('capsule.pickPhoto')}</AppText>
                <AppText variant="caption" color={theme.colors.textSecondary}>
                  {t('capsule.photoHint')}
                </AppText>
              </>
            )}
          </Pressable>
        ) : null}
        {photoError ? (
          <AppText variant="caption" color={theme.colors.error}>
            {photoError}
          </AppText>
        ) : null}

        {media === 'video' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              pickedVideo ? t('capsule.changeVideo') : t('capsule.pickVideo')
            }
            disabled={uploading}
            onPress={() => {
              void pickVideoAndRemember();
            }}
            style={{
              minHeight: 140,
              borderRadius: theme.radius.lg,
              borderWidth: 1,
              borderColor: videoError
                ? theme.colors.error
                : theme.colors.border,
              backgroundColor: theme.colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.spacing.sm,
              padding: theme.spacing.lg,
            }}
          >
            <AppIcon name="play" size="lg" color={theme.colors.primary} />
            <AppText variant="label">
              {pickedVideo ? t('capsule.changeVideo') : t('capsule.pickVideo')}
            </AppText>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {pickedVideo
                ? pickedVideo.fileName ?? t('capsule.videoAttached')
                : t('capsule.videoHint')}
            </AppText>
          </Pressable>
        ) : null}
        {videoError ? (
          <AppText variant="caption" color={theme.colors.error}>
            {videoError}
          </AppText>
        ) : null}

        {media !== 'letter' ? (
          <AppTextArea
            label={t('common.note')}
            value={note}
            onChangeText={setNote}
            placeholder={t('capsule.letterHint')}
          />
        ) : null}

        <CapsulePreview
          title={title.trim() || placeholder}
          media={media}
          note={note}
          photoUri={picked?.uri}
          unlockLabel={
            unlockAt
              ? t('capsule.unlocksOn', {
                  date: formatDay(unlockAt, i18n.language),
                })
              : t('capsule.needDate')
          }
          partner={partner}
        />
      </ScrollView>
      <AppButton
        label={t('capsule.createCta')}
        loading={busy}
        onPress={() => {
          void sealCapsule();
        }}
      />
    </Screen>
  );
}

function OccasionCard({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon: IconName;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(selected ? 1.02 : 1);

  useEffect(() => {
    scale.value = withTiming(selected ? 1.02 : 1, {
      duration: reducedMotion ? 1 : 180,
    });
  }, [reducedMotion, scale, selected]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{ width: '31%', flexGrow: 1, minWidth: 96, overflow: 'visible' }}
    >
      <Animated.View
        style={[
          {
            minHeight: 88,
            borderRadius: theme.radius.lg,
            padding: theme.spacing.md,
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.spacing.xs,
            overflow: 'visible',
            backgroundColor: selected
              ? theme.colors.surface
              : theme.mode === 'dark'
              ? '#2A2440'
              : '#F6F1FF',
            borderWidth: selected ? 2 : 1,
            borderColor: selected ? theme.colors.primary : theme.colors.border,
            shadowColor: theme.colors.primary,
            shadowOpacity: selected ? 0.28 : 0,
            shadowRadius: selected ? 6 : 0,
            shadowOffset: { width: 0, height: 0 },
            elevation: selected ? 3 : 0,
          },
          animatedStyle,
        ]}
      >
        {selected ? (
          <View style={{ position: 'absolute', top: 6, right: 6 }}>
            <AppIcon name="check" size="sm" color={theme.colors.primary} />
          </View>
        ) : null}
        <AppIcon
          name={icon}
          size="md"
          color={selected ? theme.colors.primary : theme.colors.text}
        />
        <AppText variant="caption" align="center">
          {label}
        </AppText>
      </Animated.View>
    </Pressable>
  );
}

function CapsulePreview({
  title,
  media,
  note,
  photoUri,
  unlockLabel,
  partner,
}: {
  title: string;
  media: CapsuleMediaType;
  note: string;
  photoUri?: string;
  unlockLabel: string;
  partner: string;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <AppText variant="label">{t('capsule.previewHeading')}</AppText>
      <View
        style={{
          borderRadius: theme.radius.lg,
          backgroundColor: '#F6E7C1',
          padding: theme.spacing.lg,
          gap: theme.spacing.sm,
          ...theme.shadows.md,
        }}
      >
        <AppText variant="caption" color="#8A7568">
          {t('capsuleMail.toPartner', { partner })}
        </AppText>
        <AppText variant="title" color="#3A2E28">
          {title}
        </AppText>
        {media === 'photo' && photoUri ? (
          <Image
            source={{ uri: photoUri }}
            accessibilityLabel={t('capsule.media.photo')}
            style={{
              width: '100%',
              height: 140,
              borderRadius: theme.radius.md,
            }}
          />
        ) : null}
        <AppText color="#3A2E28" numberOfLines={3}>
          {note.trim().length > 0 ? note.trim() : t(`capsule.media.${media}`)}
        </AppText>
        <AppText variant="caption" color="#8A7568">
          {unlockLabel}
        </AppText>
      </View>
    </View>
  );
}

function CapsuleCalendar({
  cursor,
  selected,
  language,
  onCursorChange,
  onPick,
}: {
  cursor: { year: number; month: number };
  selected: Date | null;
  language: string;
  onCursorChange: (next: { year: number; month: number }) => void;
  onPick: (day: Date) => void;
}) {
  const theme = useTheme();
  const today = new Date();
  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const minIndex = today.getFullYear() * 12 + today.getMonth();
  const cursorIndex = cursor.year * 12 + cursor.month;
  const maxIndex = minIndex + 18;
  const monthLabel = new Intl.DateTimeFormat(language, {
    month: 'long',
    year: 'numeric',
  }).format(new Date(cursor.year, cursor.month, 1));
  const weekdayLabels = [0, 1, 2, 3, 4, 5, 6].map(offset =>
    new Intl.DateTimeFormat(language, { weekday: 'narrow' }).format(
      new Date(2023, 0, 1 + offset),
    ),
  );
  const shift = (delta: number) => {
    const next = cursorIndex + delta;
    if (next < minIndex || next > maxIndex) {
      return;
    }
    onCursorChange({ year: Math.floor(next / 12), month: next % 12 });
  };

  return (
    <View style={{ gap: theme.spacing.sm, paddingVertical: theme.spacing.sm }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          disabled={cursorIndex <= minIndex}
          onPress={() => shift(-1)}
          style={{
            padding: theme.spacing.sm,
            opacity: cursorIndex <= minIndex ? 0.3 : 1,
          }}
        >
          <AppIcon name="chevronLeft" size="md" color={theme.colors.text} />
        </Pressable>
        <AppText variant="label">{monthLabel}</AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          disabled={cursorIndex >= maxIndex}
          onPress={() => shift(1)}
          style={{
            padding: theme.spacing.sm,
            opacity: cursorIndex >= maxIndex ? 0.3 : 1,
          }}
        >
          <AppIcon name="chevronRight" size="md" color={theme.colors.text} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {weekdayLabels.map((label, index) => (
          <View key={index} style={{ width: '14.28%', alignItems: 'center' }}>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {label}
            </AppText>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {calendarCells(cursor.year, cursor.month).map((day, index) => {
          if (!day) {
            return <View key={index} style={{ width: '14.28%', height: 40 }} />;
          }
          const past = day.getTime() < todayStart.getTime();
          const isSelected = selected !== null && sameDay(day, selected);
          const isToday = sameDay(day, today);
          return (
            <Pressable
              key={index}
              disabled={past}
              accessibilityRole="button"
              accessibilityLabel={formatDay(day, language)}
              onPress={() => onPick(day)}
              style={{
                width: '14.28%',
                height: 40,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isSelected
                    ? theme.colors.primary
                    : 'transparent',
                  borderWidth: isToday && !isSelected ? 1 : 0,
                  borderColor: theme.colors.primary,
                }}
              >
                <AppText
                  variant="label"
                  color={
                    isSelected
                      ? '#FFFFFF'
                      : past
                      ? theme.colors.textSecondary
                      : theme.colors.text
                  }
                  style={past ? { opacity: 0.4 } : undefined}
                >
                  {formatNumber(day.getDate())}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
