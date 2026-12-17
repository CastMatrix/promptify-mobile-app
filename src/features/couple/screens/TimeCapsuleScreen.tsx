import { useRef, useState } from 'react';
import {
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  AppButton,
  AppIcon,
  AppInput,
  AppModal,
  AppText,
  AppTextArea,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { CapsuleMail } from '../components/CapsuleMail';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import { createCapsule, deleteCapsule, openCapsule } from '../api/capsuleApi';
import { uploadMedia } from '../../vinyl/api/vinylApi';
import { pickPhoto, type PickedPhoto } from '../../vinyl/media/pickPhoto';
import { pickVideo, type PickedVideo } from '../../vinyl/media/pickVideo';
import {
  capsuleDaysRemaining,
  type CapsuleMediaType,
  type CapsuleViewItem,
  type CapsulesView,
} from '../model/capsule';
import {
  capsuleKeys,
  useCapsuleSync,
  useCapsulesView,
} from '../hooks/useCapsules';
import { useCoupleStore } from '../store/useCoupleStore';
import { formatNumber } from '../../../localization/formatting';

const OCCASIONS: { labelKey: string; days: number }[] = [
  { labelKey: 'capsule.occasions.anniversary', days: 42 },
  { labelKey: 'capsule.occasions.birthday', days: 18 },
  { labelKey: 'capsule.occasions.newYear', days: 24 },
  { labelKey: 'capsule.occasions.nextVisit', days: 7 },
];

const MEDIA: CapsuleMediaType[] = ['letter', 'photo', 'video'];

const DAY_MS = 86_400_000;

function mediaLabel(t: TFunction, kind: CapsuleMediaType): string {
  return t(`capsule.media.${kind}`);
}

function formatDay(when: Date, language: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(
    when,
  );
}

function unlockDateLabel(item: CapsuleViewItem, language: string): string {
  const when = new Date(item.unlockAt);
  if (!Number.isFinite(when.getTime())) {
    return '';
  }
  return formatDay(when, language);
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Month grid cells (null = padding) starting weeks on Sunday. */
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

/** A picked calendar day opens that evening (or the next evening if it passed). */
function eveningIso(day: Date): string {
  const at = new Date(day);
  at.setHours(20, 0, 0, 0);
  if (at.getTime() <= Date.now()) {
    at.setDate(at.getDate() + 1);
  }
  return at.toISOString();
}

function errorText(error: unknown): string {
  return error instanceof AppError
    ? toUserMessage(error)
    : 'Could not reach the server. Try again.';
}

export function TimeCapsuleScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const partner = useCoupleStore(state => state.partner);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  // Captured while the keyboard is down so the sheet height never changes
  // underneath the ScrollView — that resize loop made the sheet shake.
  const [sheetMaxHeight] = useState(() =>
    Math.max(320, Dimensions.get('window').height - 240),
  );

  useCapsuleSync();
  const viewQuery = useCapsulesView();
  const capsules = viewQuery.data?.capsules ?? [];

  const applyView = (next: CapsulesView) =>
    queryClient.setQueryData(capsuleKeys.view, next);
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: capsuleKeys.view });

  const createMutation = useMutation({
    mutationFn: createCapsule,
    onSuccess: view => {
      applyView(view);
      toast.show(t('capsule.sealedToast'));
    },
    onError: error => {
      invalidate();
      toast.show(errorText(error));
    },
  });
  const openMutation = useMutation({
    mutationFn: openCapsule,
    onSuccess: applyView,
    onError: invalidate,
  });
  const deleteMutation = useMutation({
    mutationFn: deleteCapsule,
    onSuccess: view => {
      applyView(view);
      setOpenId(null);
    },
    onError: error => {
      invalidate();
      toast.show(errorText(error));
    },
  });

  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [occasion, setOccasion] = useState(
    OCCASIONS[0] ?? { labelKey: 'capsule.occasions.anniversary', days: 42 },
  );
  const [customDate, setCustomDate] = useState<Date | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [calCursor, setCalCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [media, setMedia] = useState<CapsuleMediaType>('letter');
  const [picked, setPicked] = useState<PickedPhoto | null>(null);
  const [pickedVideo, setPickedVideo] = useState<PickedVideo | null>(null);
  const [uploading, setUploading] = useState(false);

  const opened = capsules.find(item => item.id === openId) ?? null;
  const nowMs = Date.now();
  const busy = createMutation.isPending || uploading;
  const canSeal =
    !busy &&
    title.trim().length > 0 &&
    (media === 'letter'
      ? note.trim().length > 0
      : media === 'photo'
      ? picked !== null
      : pickedVideo !== null);

  const letterWash = theme.mode === 'dark' ? '#2A2440' : '#F6F1FF';

  const stampOpened = (item: CapsuleViewItem) => {
    if (item.unlocked && !item.openedAt) {
      openMutation.mutate(item.id);
    }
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

  const sealCapsule = async () => {
    if (!canSeal) {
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
      createMutation.mutate(
        {
          title: title.trim(),
          body: note.trim().length > 0 ? note.trim() : undefined,
          mediaType: media,
          mediaKey,
          unlockAt: customDate
            ? eveningIso(customDate)
            : new Date(Date.now() + occasion.days * DAY_MS).toISOString(),
        },
        {
          onSuccess: () => {
            setTitle('');
            setNote('');
            setPicked(null);
            setPickedVideo(null);
            setCustomDate(null);
            setCreating(false);
          },
        },
      );
    } catch (error) {
      toast.show(errorText(error));
    } finally {
      setUploading(false);
    }
  };

  const confirmDelete = async (item: CapsuleViewItem) => {
    const agreed = await confirm({
      title: t('capsule.deleteTitle'),
      message: t('capsule.deleteMessage'),
      confirmLabel: t('capsule.deleteAction'),
      destructive: true,
    });
    if (agreed) {
      deleteMutation.mutate(item.id);
    }
  };

  return (
    <PlayFrame
      kicker={t('play.segments.dates')}
      title={t('play.tiles.timeCapsules.title')}
    >
      {!viewQuery.data ? (
        <SoftCard>
          <AppText variant="label">{t('common.loading')}</AppText>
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
      ) : capsules.length === 0 ? (
        <SoftCard>
          <AppText color={theme.colors.textSecondary}>
            {t('capsule.empty')}
          </AppText>
        </SoftCard>
      ) : null}
      {capsules.map(item => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          onPress={() => setOpenId(item.id)}
          style={{
            padding: theme.spacing.lg,
            borderRadius: theme.radius.xl,
            backgroundColor: item.unlocked
              ? theme.mode === 'dark'
                ? '#3A3020'
                : '#FFF6DE'
              : letterWash,
            gap: theme.spacing.xs,
          }}
        >
          <AppText variant="title">{item.title}</AppText>
          <AppText variant="label">{mediaLabel(t, item.mediaType)}</AppText>
          <AppText color={theme.colors.textSecondary}>
            {item.unlocked
              ? `${t('capsule.unlocked')}${
                  item.openedAt ? ` • ${t('capsule.openedBadge')}` : ''
                }`
              : t('capsule.unlocksIn', {
                  days: formatNumber(capsuleDaysRemaining(item, nowMs)),
                  date: unlockDateLabel(item, i18n.language),
                })}
          </AppText>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {item.mine
              ? t('capsule.yours')
              : t('capsule.fromPartner', { partner })}
          </AppText>
        </Pressable>
      ))}
      <AppButton
        label={t('capsule.createTitle')}
        onPress={() => setCreating(true)}
      />
      <AppModal
        visible={creating}
        title={t('capsule.createTitle')}
        onClose={() => setCreating(false)}
      >
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
          style={{ maxHeight: sheetMaxHeight }}
          contentContainerStyle={{ gap: theme.spacing.lg }}
        >
          <AppInput
            label={t('common.title')}
            value={title}
            onChangeText={setTitle}
            onFocus={() =>
              scrollRef.current?.scrollTo({ y: 0, animated: true })
            }
          />
          <AppText variant="label">{t('capsule.unlockOccasion')}</AppText>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.spacing.sm,
            }}
          >
            {OCCASIONS.map(option => (
              <AppButton
                key={option.labelKey}
                label={t(option.labelKey)}
                variant={
                  occasion.labelKey === option.labelKey && !customDate
                    ? 'primary'
                    : 'outline'
                }
                fullWidth={false}
                onPress={() => {
                  setOccasion(option);
                  setCustomDate(null);
                }}
              />
            ))}
            <AppButton
              label={
                customDate
                  ? formatDay(customDate, i18n.language)
                  : t('capsule.pickDate')
              }
              variant={customDate ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => setShowCalendar(current => !current)}
            />
          </View>
          {showCalendar ? (
            <CapsuleCalendar
              cursor={calCursor}
              selected={customDate}
              language={i18n.language}
              onCursorChange={setCalCursor}
              onPick={day => {
                setCustomDate(day);
                setShowCalendar(false);
              }}
            />
          ) : null}
          <AppText variant="label">{t('capsule.mediaHeading')}</AppText>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.spacing.sm,
            }}
          >
            {MEDIA.map(option => (
              <AppButton
                key={option}
                label={mediaLabel(t, option)}
                variant={media === option ? 'primary' : 'outline'}
                fullWidth={false}
                onPress={() => setMedia(option)}
              />
            ))}
          </View>
          {media === 'photo' ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.md,
              }}
            >
              {picked ? (
                <Image
                  source={{ uri: picked.uri }}
                  accessibilityLabel={t('capsule.media.photo')}
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: theme.radius.md,
                  }}
                />
              ) : null}
              <AppButton
                label={
                  picked ? t('capsule.changePhoto') : t('capsule.pickPhoto')
                }
                variant="outline"
                fullWidth={false}
                disabled={uploading}
                onPress={() => {
                  void pickAndRemember();
                }}
              />
            </View>
          ) : null}
          {media === 'video' ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: theme.spacing.md,
              }}
            >
              <AppButton
                label={
                  pickedVideo
                    ? t('capsule.changeVideo')
                    : t('capsule.pickVideo')
                }
                variant="outline"
                fullWidth={false}
                disabled={uploading}
                onPress={() => {
                  void pickVideoAndRemember();
                }}
              />
              {pickedVideo ? (
                <AppText variant="caption" color={theme.colors.textSecondary}>
                  {pickedVideo.fileName ?? t('capsule.videoAttached')}
                </AppText>
              ) : null}
            </View>
          ) : null}
          <AppTextArea
            label={t('common.note')}
            value={note}
            onChangeText={setNote}
            onFocus={() => scrollRef.current?.scrollToEnd({ animated: true })}
          />
          <AppButton
            label={t('capsule.sealIt')}
            disabled={!canSeal}
            onPress={() => {
              void sealCapsule();
            }}
          />
        </ScrollView>
      </AppModal>
      <AppModal
        visible={opened !== null}
        title={opened?.title ?? t('capsule.revealFallback')}
        onClose={() => setOpenId(null)}
      >
        {opened ? (
          <>
            <CapsuleMail
              capsule={opened}
              partner={partner}
              unlockDateLabel={unlockDateLabel(opened, i18n.language)}
              daysRemaining={capsuleDaysRemaining(opened, nowMs)}
              onOpened={() => stampOpened(opened)}
            />
            {opened.mine ? (
              <AppButton
                label={t('capsule.deleteAction')}
                variant="outline"
                disabled={deleteMutation.isPending}
                onPress={() => {
                  void confirmDelete(opened);
                }}
              />
            ) : null}
          </>
        ) : null}
      </AppModal>
    </PlayFrame>
  );
}

/** In-sheet month calendar for picking a custom unlock day (today or later). */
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
  // 2023-01-01 was a Sunday; narrow weekday labels follow the locale.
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
