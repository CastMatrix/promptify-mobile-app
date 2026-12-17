import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Video from 'react-native-video';

import {
  AppButton,
  AppDatePicker,
  AppIcon,
  AppInput,
  AppModal,
  AppText,
  AppTextArea,
  Screen,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { QaBackdrop } from '../components/QaBackdrop';
import { SoftCard } from '../components/SoftCard';
import { formatMemoryDate } from '../model/time';
import {
  EMOJI_CHOICES,
  PRESET_OCCASIONS,
  type CustomOccasionView,
  type MomentViewItem,
  type MomentsView,
  type PresetOccasion,
} from '../model/moment';
import {
  createCustomOccasion,
  createMoment,
  deleteCustomOccasion,
  deleteMoment,
} from '../api/momentApi';
import {
  momentsKeys,
  useMomentSync,
  useMomentsView,
} from '../hooks/useMoments';
import { uploadMedia } from '../../vinyl/api/vinylApi';
import { pickPhoto, type PickedPhoto } from '../../vinyl/media/pickPhoto';
import { pickVideo, type PickedVideo } from '../../vinyl/media/pickVideo';
import { useCoupleStore } from '../store/useCoupleStore';

type SelectedOccasion =
  | { kind: 'preset'; key: string; emoji: string; labelKey: string }
  | { kind: 'custom'; id: string; emoji: string; label: string };

function presetSelection(preset: PresetOccasion): SelectedOccasion {
  return {
    kind: 'preset',
    key: preset.key,
    emoji: preset.emoji,
    labelKey: preset.labelKey,
  };
}

function errorText(error: unknown): string {
  return error instanceof AppError
    ? toUserMessage(error)
    : 'Could not reach the server. Try again.';
}

export function SpecialMomentScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation();
  const toast = useToast();
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const partner = useCoupleStore(state => state.partner);

  useMomentSync();
  const viewQuery = useMomentsView();
  const view = viewQuery.data ?? null;
  const moments = view?.moments ?? [];
  const customOccasions = view?.occasions ?? [];

  const applyView = (next: MomentsView) =>
    queryClient.setQueryData(momentsKeys.view, next);
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: momentsKeys.view });
  const onMutationError = (error: unknown) => {
    invalidate();
    toast.show(errorText(error));
  };

  const firstPreset = PRESET_OCCASIONS[0];
  const [selected, setSelected] = useState<SelectedOccasion>(() =>
    firstPreset
      ? presetSelection(firstPreset)
      : {
          kind: 'preset',
          key: 'us',
          emoji: '✨',
          labelKey: 'specialMoment.occasions.us',
        },
  );
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [when, setWhen] = useState(() => new Date());
  const [picked, setPicked] = useState<PickedPhoto | null>(null);
  const [pickedVideo, setPickedVideo] = useState<PickedVideo | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showCustomCreate, setShowCustomCreate] = useState(false);
  const [customEmoji, setCustomEmoji] = useState<string>(
    EMOJI_CHOICES[0] ?? '✨',
  );
  const [customLabel, setCustomLabel] = useState('');
  const [openMomentId, setOpenMomentId] = useState<string | null>(null);

  const createMomentMutation = useMutation({
    mutationFn: createMoment,
    onSuccess: next => {
      applyView(next);
      toast.show(t('specialMoment.savedToast', { partner }));
    },
    onError: onMutationError,
  });
  const deleteMomentMutation = useMutation({
    mutationFn: deleteMoment,
    onSuccess: next => {
      applyView(next);
      setOpenMomentId(null);
    },
    onError: onMutationError,
  });
  const createOccasionMutation = useMutation({
    mutationFn: createCustomOccasion,
    onSuccess: next => {
      applyView(next);
      const label = customLabel.trim();
      const created = next.occasions.find(occasion => occasion.label === label);
      if (created) {
        setSelected({
          kind: 'custom',
          id: created.id,
          emoji: created.emoji,
          label: created.label,
        });
      }
      setCustomLabel('');
      setShowCustomCreate(false);
    },
    onError: onMutationError,
  });
  const deleteOccasionMutation = useMutation({
    mutationFn: deleteCustomOccasion,
    onSuccess: next => {
      applyView(next);
      if (firstPreset) {
        setSelected(presetSelection(firstPreset));
      }
    },
    onError: onMutationError,
  });

  const busy =
    uploading ||
    createMomentMutation.isPending ||
    createOccasionMutation.isPending;
  const wash = theme.mode === 'dark' ? '#3A2A24' : '#FFF4EA';

  const selectedLabel =
    selected.kind === 'preset' ? t(selected.labelKey) : selected.label;
  const selectedRef = selected.kind === 'preset' ? selected.key : selected.id;
  const selectedCustomView: CustomOccasionView | null =
    selected.kind === 'custom'
      ? customOccasions.find(occasion => occasion.id === selected.id) ?? null
      : null;
  const effectiveTitle = title.trim() || selectedLabel;
  const openedMoment: MomentViewItem | null =
    moments.find(item => item.id === openMomentId) ?? null;

  const pickAndRemember = async () => {
    try {
      const next = await pickPhoto();
      if (next) {
        setPicked(next);
        setPickedVideo(null);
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
        setPicked(null);
      }
    } catch (error) {
      toast.show(errorText(error));
    }
  };

  const save = async () => {
    if (busy) {
      return;
    }
    setUploading(true);
    try {
      let mediaKey: string | undefined;
      let mediaType: 'photo' | 'video' | undefined;
      if (picked) {
        mediaType = 'photo';
        mediaKey = await uploadMedia({
          purpose: 'reveal-photo',
          fileUri: picked.uri,
          contentType: picked.contentType,
        });
      } else if (pickedVideo) {
        mediaType = 'video';
        mediaKey = await uploadMedia({
          purpose: 'capsule-video',
          fileUri: pickedVideo.uri,
          contentType: pickedVideo.contentType,
        });
      }
      createMomentMutation.mutate(
        {
          emoji: selected.emoji,
          title: effectiveTitle,
          note: note.trim().length > 0 ? note.trim() : undefined,
          occasionRef: selectedRef,
          occasionLabel: selectedLabel,
          occurredAt: when.toISOString(),
          mediaType,
          mediaKey,
        },
        {
          onSuccess: () => {
            setTitle('');
            setNote('');
            setPicked(null);
            setPickedVideo(null);
          },
        },
      );
    } catch (error) {
      toast.show(errorText(error));
    } finally {
      setUploading(false);
    }
  };

  const confirmDeleteMoment = async (item: MomentViewItem) => {
    const agreed = await confirm({
      title: t('specialMoment.deleteMoment'),
      message: t('specialMoment.deleteMomentMessage'),
      confirmLabel: t('specialMoment.deleteMoment'),
      destructive: true,
    });
    if (agreed) {
      deleteMomentMutation.mutate(item.id);
    }
  };

  const confirmDeleteOccasion = async (occasion: CustomOccasionView) => {
    const agreed = await confirm({
      title: t('specialMoment.deleteOccasion'),
      message: t('specialMoment.deleteOccasionMessage'),
      confirmLabel: t('specialMoment.deleteOccasion'),
      destructive: true,
    });
    if (agreed) {
      deleteOccasionMutation.mutate(occasion.id);
    }
  };

  const chipStyle = (isSelected: boolean) => ({
    minHeight: Dimensions.touchTarget,
    minWidth: Dimensions.touchTarget,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: isSelected ? theme.colors.primary : 'rgba(255,255,255,0.7)',
    backgroundColor: isSelected
      ? theme.colors.primary
      : 'rgba(255,255,255,0.55)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  });

  return (
    <Screen edges={['top', 'left', 'right']} backdrop={<QaBackdrop />}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: theme.spacing.md,
        }}
      >
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('specialMoment.kicker')}
          </AppText>
          <AppText variant="headline">
            {t('play.tiles.specialMoment.title')}
          </AppText>
        </View>
        <AppButton
          label={t('common.close')}
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>

      {!view ? (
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
      ) : (
        <>
          <SoftCard style={{ backgroundColor: wash, alignItems: 'center' }}>
            <AppText variant="headline">{selected.emoji}</AppText>
            <AppText variant="title">{selectedLabel}</AppText>
            <AppText
              variant="caption"
              color={theme.colors.textSecondary}
              align="center"
            >
              {t('specialMoment.staysInVault', { partner })}
            </AppText>
            {selectedCustomView?.mine ? (
              <Pressable
                accessibilityRole="button"
                disabled={deleteOccasionMutation.isPending}
                onPress={() => {
                  void confirmDeleteOccasion(selectedCustomView);
                }}
              >
                <AppText variant="caption" color="#DC2626">
                  {t('specialMoment.deleteOccasion')}
                </AppText>
              </Pressable>
            ) : null}
          </SoftCard>

          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.spacing.sm,
            }}
          >
            {PRESET_OCCASIONS.map(preset => {
              const isSelected =
                selected.kind === 'preset' && selected.key === preset.key;
              return (
                <Pressable
                  key={preset.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={t(preset.labelKey)}
                  onPress={() => setSelected(presetSelection(preset))}
                  style={chipStyle(isSelected)}
                >
                  <AppText variant="label">{preset.emoji}</AppText>
                </Pressable>
              );
            })}
            {customOccasions.map(occasion => {
              const isSelected =
                selected.kind === 'custom' && selected.id === occasion.id;
              return (
                <Pressable
                  key={occasion.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={occasion.label}
                  onPress={() =>
                    setSelected({
                      kind: 'custom',
                      id: occasion.id,
                      emoji: occasion.emoji,
                      label: occasion.label,
                    })
                  }
                  style={chipStyle(isSelected)}
                >
                  <AppText variant="label">{occasion.emoji}</AppText>
                </Pressable>
              );
            })}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('specialMoment.createOccasion')}
              onPress={() => setShowCustomCreate(current => !current)}
              style={chipStyle(false)}
            >
              <AppText variant="label" color={theme.colors.primary}>
                +
              </AppText>
            </Pressable>
          </View>

          {showCustomCreate ? (
            <SoftCard style={{ gap: theme.spacing.md }}>
              <AppText variant="label">
                {t('specialMoment.customOccasionTitle')}
              </AppText>
              <AppInput
                label={t('specialMoment.emojiField')}
                value={customEmoji}
                onChangeText={setCustomEmoji}
                maxLength={32}
                placeholder="✨"
              />
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: theme.spacing.sm,
                }}
              >
                {EMOJI_CHOICES.map(emoji => {
                  const isPicked = emoji === customEmoji;
                  return (
                    <Pressable
                      key={emoji}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isPicked }}
                      accessibilityLabel={emoji}
                      onPress={() => setCustomEmoji(emoji)}
                      style={chipStyle(isPicked)}
                    >
                      <AppText variant="label">{emoji}</AppText>
                    </Pressable>
                  );
                })}
              </View>
              <AppInput
                label={t('specialMoment.occasionNameField')}
                value={customLabel}
                onChangeText={setCustomLabel}
                maxLength={40}
              />
              <AppButton
                label={t('specialMoment.createOccasion')}
                disabled={
                  createOccasionMutation.isPending ||
                  customLabel.trim().length === 0 ||
                  customEmoji.trim().length === 0
                }
                onPress={() =>
                  createOccasionMutation.mutate({
                    emoji: customEmoji,
                    label: customLabel.trim(),
                  })
                }
              />
            </SoftCard>
          ) : null}

          <AppInput
            label={t('specialMoment.nameField')}
            value={title}
            onChangeText={setTitle}
            placeholder={selectedLabel}
            helperText={t('specialMoment.nameHelper')}
            maxLength={60}
          />
          <AppTextArea
            label={t('specialMoment.whatHappened')}
            value={note}
            onChangeText={setNote}
            placeholder={t('specialMoment.notePlaceholder')}
            maxLength={1000}
          />
          <AppDatePicker
            label={t('specialMoment.whenField')}
            value={when}
            onChange={setWhen}
          />

          <View style={{ gap: theme.spacing.sm }}>
            <AppText variant="label">{t('specialMoment.mediaHeading')}</AppText>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: theme.spacing.sm,
              }}
            >
              <AppButton
                label={t('capsule.pickPhoto')}
                variant="outline"
                fullWidth={false}
                disabled={uploading}
                onPress={() => {
                  void pickAndRemember();
                }}
              />
              <AppButton
                label={t('capsule.pickVideo')}
                variant="outline"
                fullWidth={false}
                disabled={uploading}
                onPress={() => {
                  void pickVideoAndRemember();
                }}
              />
              {picked ? (
                <>
                  <Image
                    source={{ uri: picked.uri }}
                    accessibilityLabel={t('capsule.media.photo')}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: theme.radius.sm,
                    }}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('capsule.changePhoto')}
                    hitSlop={8}
                    onPress={() => setPicked(null)}
                  >
                    <AppIcon name="close" size="sm" color={theme.colors.text} />
                  </Pressable>
                </>
              ) : null}
              {pickedVideo ? (
                <>
                  <AppText variant="caption" color={theme.colors.textSecondary}>
                    {pickedVideo.fileName ?? t('capsule.videoAttached')}
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('capsule.changeVideo')}
                    hitSlop={8}
                    onPress={() => setPickedVideo(null)}
                  >
                    <AppIcon name="close" size="sm" color={theme.colors.text} />
                  </Pressable>
                </>
              ) : null}
            </View>
          </View>

          <AppButton
            label={t('specialMoment.saveMoment')}
            disabled={busy}
            onPress={() => {
              void save();
            }}
          />

          {moments.length > 0 ? (
            <View style={{ gap: theme.spacing.sm }}>
              <AppText variant="title">
                {t('specialMoment.alreadyKept')}
              </AppText>
              {moments.map(item => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => setOpenMomentId(item.id)}
                >
                  <SoftCard>
                    <AppText variant="label">
                      {`${item.emoji}  ${item.title}`}
                    </AppText>
                    {item.note ? (
                      <AppText
                        variant="caption"
                        color={theme.colors.textSecondary}
                      >
                        {item.note}
                      </AppText>
                    ) : null}
                    <AppText
                      variant="caption"
                      color={theme.colors.textSecondary}
                    >
                      {formatMemoryDate(item.occurredAt)}
                    </AppText>
                    {item.mediaType === 'photo' && item.mediaUrl ? (
                      <Image
                        source={{ uri: item.mediaUrl }}
                        accessibilityLabel={item.title}
                        resizeMode="cover"
                        style={{
                          width: '100%',
                          height: 160,
                          borderRadius: theme.radius.md,
                        }}
                      />
                    ) : item.mediaType === 'video' ? (
                      <View
                        style={{
                          height: 120,
                          borderRadius: theme.radius.md,
                          backgroundColor: '#1C1917',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: theme.spacing.xs,
                        }}
                      >
                        <AppText variant="headline" color="#F6E7C1">
                          ▶
                        </AppText>
                        <AppText variant="caption" color="#F6E7C1">
                          {t('capsule.media.video')}
                        </AppText>
                      </View>
                    ) : null}
                  </SoftCard>
                </Pressable>
              ))}
            </View>
          ) : (
            <SoftCard>
              <AppText color={theme.colors.textSecondary}>
                {t('specialMoment.empty')}
              </AppText>
            </SoftCard>
          )}
        </>
      )}

      <AppModal
        visible={openedMoment !== null}
        title={openedMoment?.title ?? t('specialMoment.alreadyKept')}
        onClose={() => setOpenMomentId(null)}
      >
        {openedMoment ? (
          <View style={{ gap: theme.spacing.md }}>
            <AppText variant="label">{`${openedMoment.emoji}  ${openedMoment.occasionLabel}`}</AppText>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {formatMemoryDate(openedMoment.occurredAt)}
            </AppText>
            {openedMoment.note ? <AppText>{openedMoment.note}</AppText> : null}
            {openedMoment.mediaType === 'photo' && openedMoment.mediaUrl ? (
              <Image
                source={{ uri: openedMoment.mediaUrl }}
                accessibilityLabel={openedMoment.title}
                resizeMode="cover"
                style={{
                  width: '100%',
                  height: 220,
                  borderRadius: theme.radius.md,
                }}
              />
            ) : openedMoment.mediaType === 'video' && openedMoment.mediaUrl ? (
              <MomentVideo uri={openedMoment.mediaUrl} />
            ) : null}
            {openedMoment.mine ? (
              <AppButton
                label={t('specialMoment.deleteMoment')}
                variant="outline"
                disabled={deleteMomentMutation.isPending}
                onPress={() => {
                  void confirmDeleteMoment(openedMoment);
                }}
              />
            ) : null}
          </View>
        ) : null}
      </AppModal>
    </Screen>
  );
}

function MomentVideo({ uri }: { uri: string }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [playing, setPlaying] = useState(false);
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <View
        style={{
          height: 220,
          borderRadius: theme.radius.md,
          overflow: 'hidden',
          backgroundColor: '#000000',
        }}
      >
        <Video
          source={{ uri }}
          resizeMode="contain"
          paused={!playing}
          repeat={false}
          playInBackground={false}
          style={{ width: '100%', height: '100%' }}
          onEnd={() => setPlaying(false)}
          onError={() => setPlaying(false)}
        />
      </View>
      <AppButton
        label={
          playing ? t('capsuleMail.pauseButton') : t('capsuleMail.playButton')
        }
        variant="outline"
        fullWidth={false}
        onPress={() => setPlaying(current => !current)}
      />
    </View>
  );
}
