import { useRef, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../design-system/components';
import { useToast } from '../../../design-system/components/AppToast';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { ComposeHeader } from '../components/ComposeHeader';
import { PlayTileIcon } from '../components/PlayTileIcon';
import { SnapVoicePill } from '../components/SnapVoicePill';
import {
  voiceRecorder,
  VOICE_CONTENT_TYPE,
} from '../../vinyl/audio/voiceRecorder';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { useCoupleStore } from '../store/useCoupleStore';
import { uploadSnapMedia, uploadSnapPhoto } from '../api/coupleApi';
import {
  useCreateSnap,
  useMemories,
  useReactToMemory,
} from '../hooks/useMemories';
import { captureSnapPhoto, type SnapPhoto } from '../media/pickSnap';
import { pickPhoto } from '../../vinyl/media/pickPhoto';
import { formatRelativeTime } from '../../../localization/formatting';

// Mirrors the backend REACTION_EMOJI set (see VaultScreen).
const SNAP_REACTIONS = ['❤️', '🔥', '🥰', '😂', '😢'];

export function SnapScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const responsive = useResponsive();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const partner = useCoupleStore(state => state.partner);
  const { home } = usePartnerHome();
  const displayPartner = home.data?.partnerName ?? partner;
  const createSnap = useCreateSnap();
  const snapThreadQuery = useMemories('snap');
  const reactToSnap = useReactToMemory();

  const [snapPhoto, setSnapPhoto] = useState<SnapPhoto | null>(null);
  const snapSendInFlight = useRef(false);
  const snapScrollRef = useRef<{
    scrollToEnd: (options?: { animated?: boolean }) => void;
  } | null>(null);
  const [fullPhotoUri, setFullPhotoUri] = useState<string | null>(null);
  const [snapCaption, setSnapCaption] = useState('');
  const [voiceClip, setVoiceClip] = useState<{
    uri: string;
    durationMs: number;
    waveform: number[];
  } | null>(null);
  const [recordingSnapVoice, setRecordingSnapVoice] = useState(false);
  const [recordElapsedMs, setRecordElapsedMs] = useState(0);
  const snapVoiceStopping = useRef(false);
  const [snapPickerOpen, setSnapPickerOpen] = useState(false);
  // API returns newest first; chat reads oldest → newest.
  const snapThread = [...(snapThreadQuery.data ?? [])].reverse();

  const pageDark = theme.mode === 'dark';
  const glass = {
    backgroundColor: pageDark
      ? 'rgba(12,16,28,0.38)'
      : 'rgba(255,255,255,0.55)',
    borderColor: pageDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)',
  };
  const glassInk = pageDark ? '#FAF7F2' : '#2C2420';
  const glassMuted = pageDark ? 'rgba(250,247,242,0.76)' : '#5C534C';

  const pickFromCamera = async () => {
    try {
      const photo = await captureSnapPhoto();
      if (photo) {
        setSnapPhoto(photo);
      }
    } catch {
      toast.show(t('errors.snapPhotoFailed'));
    }
  };
  const pickFromGallery = async () => {
    try {
      const photo = await pickPhoto();
      if (photo) {
        setSnapPhoto(photo);
      }
    } catch {
      toast.show(t('errors.snapPhotoFailed'));
    }
  };
  const snapVoiceWaveform = (seedMs: number): number[] =>
    Array.from({ length: 28 }, (_, index) => {
      const wave =
        Math.sin(seedMs * 0.013 + index * 1.9) * 0.5 +
        Math.sin(index * 0.7 + 1.3) * 0.3;
      return Math.min(1, Math.max(0.15, 0.55 + wave * 0.45));
    });
  const formatRecordClock = (ms: number): string => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  };
  const stopSnapVoice = async () => {
    if (snapVoiceStopping.current) {
      return;
    }
    snapVoiceStopping.current = true;
    try {
      const clip = await voiceRecorder.stop();
      setRecordingSnapVoice(false);
      setRecordElapsedMs(0);
      if (clip.durationMs >= 800) {
        setVoiceClip({
          uri: clip.uri,
          durationMs: clip.durationMs,
          waveform: snapVoiceWaveform(clip.durationMs),
        });
      }
    } catch {
      setRecordingSnapVoice(false);
      setRecordElapsedMs(0);
      toast.show(t('errors.voiceRecordFailed'));
    } finally {
      snapVoiceStopping.current = false;
    }
  };
  const startSnapVoice = async () => {
    try {
      setRecordElapsedMs(0);
      await voiceRecorder.start(ms => {
        setRecordElapsedMs(ms);
        if (ms >= 30000) {
          void stopSnapVoice();
        }
      });
      setRecordingSnapVoice(true);
    } catch {
      setRecordingSnapVoice(false);
      toast.show(t('errors.voiceRecordFailed'));
    }
  };
  const cancelSnapVoice = async () => {
    await voiceRecorder.cancel().catch(() => undefined);
    setRecordingSnapVoice(false);
    setRecordElapsedMs(0);
  };
  const sendSnapFromChat = async () => {
    if (!snapPhoto || snapSendInFlight.current) {
      return;
    }
    snapSendInFlight.current = true;
    try {
      const mediaKey = await uploadSnapPhoto({
        fileUri: snapPhoto.uri,
        contentType: snapPhoto.contentType,
      });
      let voiceMediaKey: string | undefined;
      if (voiceClip) {
        voiceMediaKey = await uploadSnapMedia({
          fileUri: voiceClip.uri,
          contentType: VOICE_CONTENT_TYPE,
          purpose: 'voice-note',
        });
      }
      const caption = snapCaption.trim();
      await createSnap.mutateAsync({
        mediaKey,
        note: caption ? caption : undefined,
        voiceMediaKey,
        voiceDurationMs: voiceClip?.durationMs,
        voiceWaveform: voiceClip?.waveform,
      });
      setSnapPhoto(null);
      setSnapCaption('');
      setVoiceClip(null);
    } catch {
      toast.show(t('errors.snapSendFailed'));
    } finally {
      snapSendInFlight.current = false;
    }
  };
  const handleReactSnap = (memoryId: string, emoji: string) => {
    reactToSnap.mutate(
      { memoryId, emoji },
      {
        onError: () => toast.show(t('errors.reactionFailed')),
      },
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={{ flex: 1, backgroundColor: 'transparent' }}
      >
        <ComposeHeader
          title={t('modes.snap').replace(/[^\p{L}]+/u, '')}
          onBack={() => navigation.goBack()}
          showClose={false}
        />
        <ScrollView
          key={`snap-${snapThread.length}`}
          contentOffset={{ x: 0, y: 100000 }}
          ref={node => {
            snapScrollRef.current = node as unknown as {
              scrollToEnd: (options?: { animated?: boolean }) => void;
            } | null;
          }}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            snapScrollRef.current?.scrollToEnd({ animated: false });
          }}
          contentContainerStyle={{
            width: '100%',
            maxWidth: responsive.contentMaxWidth,
            alignSelf: 'center',
            paddingHorizontal: responsive.horizontalPadding,
            paddingVertical: theme.spacing.lg,
            gap: theme.spacing.lg,
          }}
        >
          <View style={{ gap: theme.spacing.md }}>
            {snapThreadQuery.isPending ? (
              <AppText variant="caption" color={glassMuted} align="center">
                {t('vault.loading')}
              </AppText>
            ) : snapThreadQuery.isError ? (
              <AppText variant="caption" color={glassMuted} align="center">
                {t('vault.loadFailed')}
              </AppText>
            ) : snapThread.length === 0 ? (
              <AppText align="center" color={glassMuted}>
                {t('snapCapture.hint')}
              </AppText>
            ) : (
              snapThread.map(memory => {
                const mine =
                  home.data?.youId != null &&
                  memory.authorId === home.data.youId;
                return (
                  <View
                    key={memory.id}
                    style={{
                      alignSelf: mine ? 'flex-end' : 'flex-start',
                      maxWidth: '82%',
                      gap: theme.spacing.xs,
                    }}
                  >
                    <View
                      style={{
                        backgroundColor: glass.backgroundColor,
                        borderWidth: 1,
                        borderColor: glass.borderColor,
                        borderRadius: theme.radius.xl,
                        padding: 6,
                        gap: 4,
                        // Keep caption + voice pill within the
                        // 160dp photo above them (160 + padding).
                        width: memory.snap?.photoUrl ? 172 : undefined,
                      }}
                    >
                      {memory.snap?.photoUrl ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={memory.title}
                          onPress={() =>
                            setFullPhotoUri(memory.snap?.photoUrl ?? null)
                          }
                        >
                          <Image
                            source={{ uri: memory.snap.photoUrl }}
                            style={{
                              width: 160,
                              height: 160,
                              borderRadius: theme.radius.lg,
                            }}
                          />
                        </Pressable>
                      ) : (
                        <AppText color={glassInk}>{memory.title}</AppText>
                      )}
                      {memory.note ? (
                        <AppText color={glassInk}>{memory.note}</AppText>
                      ) : null}
                      {memory.snap?.voice?.url ? (
                        <SnapVoicePill
                          uri={memory.snap.voice.url}
                          durationMs={memory.snap.voice.durationMs}
                          waveform={memory.snap.voice.waveform}
                          inkColor={glassInk}
                        />
                      ) : null}
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: theme.spacing.xs,
                        }}
                      >
                        <AppText
                          variant="caption"
                          color={glassMuted}
                          style={{ fontSize: 10, lineHeight: 12 }}
                        >
                          {formatRelativeTime(memory.createdAt)}
                        </AppText>
                        {memory.reactionEmoji ? (
                          <AppText>{memory.reactionEmoji}</AppText>
                        ) : null}
                      </View>
                    </View>
                    {!mine ? (
                      <View
                        style={{
                          flexDirection: 'row',
                          gap: theme.spacing.xs,
                        }}
                      >
                        {SNAP_REACTIONS.map(emoji => (
                          <Pressable
                            key={emoji}
                            accessibilityRole="button"
                            accessibilityLabel={emoji}
                            accessibilityState={{
                              selected: memory.reactionEmoji === emoji,
                            }}
                            onPress={() => handleReactSnap(memory.id, emoji)}
                            style={{
                              minWidth: 32,
                              minHeight: 32,
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderRadius: theme.radius.pill,
                              backgroundColor:
                                memory.reactionEmoji === emoji
                                  ? theme.colors.lavender
                                  : glass.backgroundColor,
                              borderWidth: 1,
                              borderColor: glass.borderColor,
                            }}
                          >
                            <AppText>{emoji}</AppText>
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
        <View
          style={{
            paddingHorizontal: responsive.horizontalPadding,
            paddingTop: theme.spacing.sm,
            paddingBottom: theme.spacing.sm,
            gap: theme.spacing.sm,
          }}
        >
          {snapPhoto ? (
            recordingSnapVoice ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.sm,
                }}
              >
                <View
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: '#E5484D',
                  }}
                />
                <AppText
                  color={glassInk}
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatRecordClock(recordElapsedMs)}
                </AppText>
                <View style={{ flex: 1 }} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('voiceSticker.stopButton')}
                  onPress={() => {
                    void stopSnapVoice();
                  }}
                  style={{
                    minHeight: 44,
                    paddingHorizontal: theme.spacing.md,
                    borderRadius: 22,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: theme.colors.primary,
                  }}
                >
                  <AppText color={theme.colors.onPrimary}>
                    {t('voiceSticker.stopButton')}
                  </AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('snapCapture.removePhoto')}
                  onPress={() => {
                    void cancelSnapVoice();
                  }}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: glass.backgroundColor,
                    borderWidth: 1,
                    borderColor: glass.borderColor,
                  }}
                >
                  <AppText color={glassInk}>{'✕'}</AppText>
                </Pressable>
              </View>
            ) : (
              <View style={{ gap: theme.spacing.sm }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: theme.spacing.sm,
                  }}
                >
                  <Image
                    source={{ uri: snapPhoto.uri }}
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: theme.radius.md,
                    }}
                  />
                  <TextInput
                    value={snapCaption}
                    onChangeText={setSnapCaption}
                    placeholder={t('snapCapture.captionPlaceholder')}
                    placeholderTextColor={glassMuted}
                    maxLength={200}
                    style={{
                      flex: 1,
                      height: 44,
                      borderRadius: 22,
                      paddingHorizontal: theme.spacing.md,
                      backgroundColor: glass.backgroundColor,
                      borderWidth: 1,
                      borderColor: glass.borderColor,
                      color: glassInk,
                    }}
                  />
                  {voiceClip ? null : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('snapCapture.addVoice')}
                      onPress={() => {
                        void startSnapVoice();
                      }}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: glass.backgroundColor,
                        borderWidth: 1,
                        borderColor: glass.borderColor,
                      }}
                    >
                      <AppText style={{ fontSize: 17 }}>{'🎙'}</AppText>
                    </Pressable>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('snapCapture.removePhoto')}
                    onPress={() => {
                      setSnapPhoto(null);
                      setSnapCaption('');
                      setVoiceClip(null);
                    }}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: glass.backgroundColor,
                      borderWidth: 1,
                      borderColor: glass.borderColor,
                    }}
                  >
                    <AppText color={glassInk}>{'✕'}</AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('today.sendToHomeScreen', {
                      partner: displayPartner,
                    })}
                    onPress={() => {
                      void sendSnapFromChat();
                    }}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: theme.colors.primary,
                    }}
                  >
                    <PlayTileIcon
                      name="send"
                      size={20}
                      color={theme.colors.onPrimary}
                    />
                  </Pressable>
                </View>
                {voiceClip ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: theme.spacing.sm,
                    }}
                  >
                    <SnapVoicePill
                      uri={voiceClip.uri}
                      durationMs={voiceClip.durationMs}
                      waveform={voiceClip.waveform}
                      inkColor={glassInk}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('snapCapture.removePhoto')}
                      onPress={() => setVoiceClip(null)}
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: glass.backgroundColor,
                        borderWidth: 1,
                        borderColor: glass.borderColor,
                      }}
                    >
                      <AppText color={glassInk}>{'✕'}</AppText>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            )
          ) : (
            <View
              style={{
                position: 'relative',
                flexDirection: 'row',
                justifyContent: 'center',
              }}
            >
              {snapPickerOpen ? (
                <View
                  style={{
                    position: 'absolute',
                    bottom: '100%',
                    left: 0,
                    right: 0,
                    alignItems: 'center',
                    marginBottom: theme.spacing.xs,
                    zIndex: 5,
                    elevation: 5,
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      gap: theme.spacing.md,
                      backgroundColor: theme.colors.surface,
                      borderWidth: 1,
                      borderColor: theme.colors.border,
                      borderRadius: theme.radius.xl,
                      paddingVertical: theme.spacing.sm,
                      paddingHorizontal: theme.spacing.md,
                    }}
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('snapCapture.takePhoto')}
                      onPress={() => {
                        setSnapPickerOpen(false);
                        void pickFromCamera();
                      }}
                      style={{
                        alignItems: 'center',
                        gap: theme.spacing.xs,
                      }}
                    >
                      <PlayTileIcon name="camera" size={26} />
                      <AppText variant="caption" numberOfLines={1}>
                        {t('snapCapture.takePhoto')}
                      </AppText>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('snapCapture.choosePhoto')}
                      onPress={() => {
                        setSnapPickerOpen(false);
                        void pickFromGallery();
                      }}
                      style={{
                        alignItems: 'center',
                        gap: theme.spacing.xs,
                      }}
                    >
                      <PlayTileIcon name="image" size={26} />
                      <AppText variant="caption" numberOfLines={1}>
                        {t('snapCapture.choosePhoto')}
                      </AppText>
                    </Pressable>
                  </View>
                </View>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('snapCapture.addPhoto')}
                accessibilityState={{ expanded: snapPickerOpen }}
                onPress={() => setSnapPickerOpen(open => !open)}
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#6D28D9',
                }}
              >
                <PlayTileIcon
                  name="camera"
                  size={30}
                  color={theme.colors.onPrimary}
                />
              </Pressable>
            </View>
          )}
        </View>
      </SafeAreaView>
      <Modal
        visible={fullPhotoUri != null}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setFullPhotoUri(null)}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={() => setFullPhotoUri(null)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.92)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {fullPhotoUri ? (
            <Image
              source={{ uri: fullPhotoUri }}
              resizeMode="contain"
              style={{ width: responsive.width, height: responsive.height }}
            />
          ) : null}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: insets.top + theme.spacing.sm,
              right: insets.right + theme.spacing.md,
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.18)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.35)',
            }}
          >
            <AppText color="#FFFFFF">{'✕'}</AppText>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
