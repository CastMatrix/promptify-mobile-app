import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Image,
  Linking,
  PanResponder,
  Pressable,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  usePhotoOutput,
  usePreviewOutput,
} from 'react-native-vision-camera';

import {
  AppButton,
  AppText,
  useToast,
} from '../../../design-system/components';
import { AppIcon } from '../../../design-system/components/AppIcon';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PlayTileIcon } from '../components/PlayTileIcon';
import { SnapVoicePill } from '../components/SnapVoicePill';
import {
  voiceRecorder,
  VOICE_CONTENT_TYPE,
} from '../../vinyl/audio/voiceRecorder';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { useCoupleStore } from '../store/useCoupleStore';
import { uploadSnapMedia, uploadSnapPhoto } from '../api/coupleApi';
import { useCreateSnap } from '../hooks/useMemories';
import { pickPhoto } from '../../vinyl/media/pickPhoto';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';

interface SnapCaptureItem {
  id: string;
  uri: string;
  contentType: string;
}

interface VoiceClip {
  uri: string;
  durationMs: number;
  waveform: number[];
}

const CIRCLE_BG = 'rgba(0,0,0,0.45)';

function fakeWaveform(seedMs: number): number[] {
  return Array.from({ length: 28 }, (_, index) => {
    const wave =
      Math.sin(seedMs * 0.013 + index * 1.9) * 0.5 +
      Math.sin(index * 0.7 + 1.3) * 0.3;
    return Math.min(1, Math.max(0.15, 0.55 + wave * 0.45));
  });
}

function formatRecordClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Snapchat-style snap camera: full-screen live camera, tap the shutter to
 * capture into a session pile, swipe up for the bottom page of captures,
 * tap one to preview and send it to your partner.
 */
export function SnapCameraScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const isFocused = useIsFocused();
  const { height: windowHeight } = useWindowDimensions();
  const partner = useCoupleStore(state => state.partner);
  const { home } = usePartnerHome();
  const displayPartner = home.data?.partnerName ?? partner;
  const createSnap = useCreateSnap();

  const permission = useCameraPermission();
  const [position, setPosition] = useState<'front' | 'back'>('front');
  const device = useCameraDevice(position);
  const photoOutput = usePhotoOutput({
    targetResolution: { width: 1600, height: 1600 },
    containerFormat: 'jpeg',
    quality: 0.85,
  });
  const previewOutput = usePreviewOutput();
  const [flashOn, setFlashOn] = useState(false);
  const [cameraError, setCameraError] = useState(false);

  const [captures, setCaptures] = useState<SnapCaptureItem[]>([]);
  const captureSeq = useRef(0);
  const [capturing, setCapturing] = useState(false);
  const [flashPulse, setFlashPulse] = useState(false);

  const [previewId, setPreviewId] = useState<string | null>(null);
  const previewCapture = captures.find(item => item.id === previewId) ?? null;
  const [caption, setCaption] = useState('');
  const [sending, setSending] = useState(false);

  const [voiceClip, setVoiceClip] = useState<VoiceClip | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordElapsedMs, setRecordElapsedMs] = useState(0);
  const voiceStopping = useRef(false);

  // Bottom sheet of captures, animated in from below.
  const sheetHeight = Math.round(windowHeight * 0.62);
  const sheetY = useRef(new Animated.Value(sheetHeight)).current;
  const [sheetOpen, setSheetOpen] = useState(false);

  const openSheet = useCallback(() => {
    setSheetOpen(true);
    Animated.spring(sheetY, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 0,
    }).start();
  }, [sheetY]);

  const closeSheet = useCallback(() => {
    Animated.timing(sheetY, {
      toValue: sheetHeight,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setSheetOpen(false));
  }, [sheetHeight, sheetY]);

  const openSheetRef = useRef(openSheet);
  openSheetRef.current = openSheet;

  const swipeUpResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        gesture.dy < -14 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dy < -60) {
          openSheetRef.current();
        }
      },
    }),
  ).current;

  const sheetDragResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dy) > Math.abs(gesture.dx) && gesture.dy > 6,
      onPanResponderMove: (_, gesture) => {
        sheetY.setValue(Math.max(0, gesture.dy));
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dy > 90) {
          Animated.timing(sheetY, {
            toValue: sheetHeight,
            duration: 160,
            useNativeDriver: true,
          }).start(() => setSheetOpen(false));
        } else {
          Animated.spring(sheetY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 0,
          }).start();
        }
      },
    }),
  ).current;

  useEffect(() => {
    if (!permission.hasPermission && permission.canRequestPermission) {
      void permission.requestPermission();
    }
  }, [permission.hasPermission, permission.canRequestPermission, permission]);

  const makeCaptureId = () => {
    captureSeq.current += 1;
    return `snap-${captureSeq.current}-${Date.now()}`;
  };

  const takeSnap = async () => {
    if (capturing || previewCapture) {
      return;
    }
    setCapturing(true);
    try {
      const wantsFlash = flashOn && device?.hasFlash === true;
      const file = await photoOutput.capturePhotoToFile(
        { flashMode: wantsFlash ? 'on' : 'off' },
        {},
      );
      const item: SnapCaptureItem = {
        id: makeCaptureId(),
        uri: file.filePath.startsWith('file://')
          ? file.filePath
          : `file://${file.filePath}`,
        contentType: 'image/jpeg',
      };
      setCaptures(previous => [item, ...previous]);
      setFlashPulse(true);
      setTimeout(() => setFlashPulse(false), 140);
    } catch {
      toast.show(t('errors.snapPhotoFailed'));
    } finally {
      setCapturing(false);
    }
  };

  const resetPreviewState = () => {
    setCaption('');
    setVoiceClip(null);
    setRecording(false);
    setRecordElapsedMs(0);
  };

  const openPreview = (item: SnapCaptureItem) => {
    setSheetOpen(false);
    sheetY.setValue(sheetHeight);
    resetPreviewState();
    setPreviewId(item.id);
  };

  const closePreview = () => {
    if (recording) {
      void voiceRecorder.cancel().catch(() => undefined);
    }
    resetPreviewState();
    setPreviewId(null);
  };

  const discardPreview = () => {
    if (!previewCapture) {
      return;
    }
    if (recording) {
      void voiceRecorder.cancel().catch(() => undefined);
    }
    setCaptures(previous =>
      previous.filter(item => item.id !== previewCapture.id),
    );
    resetPreviewState();
    setPreviewId(null);
  };

  const pickFromGallery = async () => {
    try {
      const photo = await pickPhoto();
      if (!photo) {
        return;
      }
      const item: SnapCaptureItem = {
        id: makeCaptureId(),
        uri: photo.uri,
        contentType: photo.contentType,
      };
      setCaptures(previous => [item, ...previous]);
      openPreview(item);
    } catch {
      toast.show(t('errors.snapPhotoFailed'));
    }
  };

  const stopVoice = async () => {
    if (voiceStopping.current) {
      return;
    }
    voiceStopping.current = true;
    try {
      const clip = await voiceRecorder.stop();
      setRecording(false);
      setRecordElapsedMs(0);
      if (clip.durationMs >= 800) {
        setVoiceClip({
          uri: clip.uri,
          durationMs: clip.durationMs,
          waveform: fakeWaveform(clip.durationMs),
        });
      }
    } catch {
      setRecording(false);
      setRecordElapsedMs(0);
      toast.show(t('errors.voiceRecordFailed'));
    } finally {
      voiceStopping.current = false;
    }
  };

  const startVoice = async () => {
    try {
      setRecordElapsedMs(0);
      await voiceRecorder.start(ms => {
        setRecordElapsedMs(ms);
        if (ms >= 30000) {
          void stopVoice();
        }
      });
      setRecording(true);
    } catch {
      setRecording(false);
      toast.show(t('errors.voiceRecordFailed'));
    }
  };

  const cancelVoice = async () => {
    await voiceRecorder.cancel().catch(() => undefined);
    setRecording(false);
    setRecordElapsedMs(0);
  };

  const sendSnap = async () => {
    if (!previewCapture || sending) {
      return;
    }
    setSending(true);
    try {
      const mediaKey = await uploadSnapPhoto({
        fileUri: previewCapture.uri,
        contentType: previewCapture.contentType,
      });
      let voiceMediaKey: string | undefined;
      if (voiceClip) {
        voiceMediaKey = await uploadSnapMedia({
          fileUri: voiceClip.uri,
          contentType: VOICE_CONTENT_TYPE,
          purpose: 'voice-note',
        });
      }
      const trimmedCaption = caption.trim();
      await createSnap.mutateAsync({
        mediaKey,
        note: trimmedCaption ? trimmedCaption : undefined,
        voiceMediaKey,
        voiceDurationMs: voiceClip?.durationMs,
        voiceWaveform: voiceClip?.waveform,
      });
      setCaptures(previous =>
        previous.filter(item => item.id !== previewCapture.id),
      );
      resetPreviewState();
      setPreviewId(null);
      toast.show(t('snapCamera.snapSent', { partner: displayPartner }));
    } catch {
      toast.show(t('errors.snapSendFailed'));
    } finally {
      setSending(false);
    }
  };

  if (!permission.hasPermission) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#000000',
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.lg,
          gap: theme.spacing.md,
        }}
      >
        <AppText variant="title" color="#FFFFFF" align="center">
          {t('snapCamera.cameraPermissionTitle')}
        </AppText>
        <AppText color="rgba(255,255,255,0.75)" align="center">
          {t('snapCamera.cameraPermissionBody')}
        </AppText>
        <AppButton
          label={
            permission.canRequestPermission
              ? t('snapCamera.enableCamera')
              : t('snapCamera.openSettings')
          }
          onPress={() => {
            if (permission.canRequestPermission) {
              void permission.requestPermission();
            } else {
              void Linking.openSettings();
            }
          }}
        />
        <AppButton
          label={t('common.close')}
          variant="ghost"
          onPress={() => navigation.goBack()}
        />
      </View>
    );
  }

  const latestCapture = captures[0] ?? null;
  const flashAvailable = device?.hasFlash === true;
  const circleButton = {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: CIRCLE_BG,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  return (
    <View
      style={{ flex: 1, backgroundColor: '#000000' }}
      {...(previewCapture || sheetOpen ? {} : swipeUpResponder.panHandlers)}
    >
      <Camera
        isActive={isFocused && !previewCapture}
        device={device ?? position}
        outputs={[photoOutput, previewOutput]}
        torchMode={flashOn && flashAvailable ? 'on' : 'off'}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        resizeMode="cover"
        onStarted={() => setCameraError(false)}
        onError={error => {
          console.warn('[SnapCamera] camera session error', error);
          setCameraError(true);
        }}
      />
      {flashPulse ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: '#FFFFFF',
            opacity: 0.55,
          }}
        />
      ) : null}
      {cameraError ? (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: theme.spacing.lg,
          }}
        >
          <AppText color="#FFFFFF" align="center">
            {t('snapCamera.cameraUnavailable')}
          </AppText>
        </View>
      ) : null}

      {/* Top chrome */}
      <View
        style={{
          position: 'absolute',
          top: insets.top + theme.spacing.sm,
          left: theme.spacing.md,
          right: theme.spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={() => navigation.goBack()}
          style={circleButton}
        >
          <AppIcon name="close" color="#FFFFFF" />
        </Pressable>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          {flashAvailable ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('snapCamera.toggleFlash')}
              accessibilityState={{ selected: flashOn }}
              onPress={() => setFlashOn(current => !current)}
              style={{
                ...circleButton,
                backgroundColor: flashOn ? theme.colors.primary : CIRCLE_BG,
              }}
            >
              <AppIcon name="flash" color="#FFFFFF" />
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('snapCamera.openThread')}
            onPress={() => navigation.navigate('Snap')}
            style={circleButton}
          >
            <AppIcon name="chat" color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Bottom controls */}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingBottom: insets.bottom + theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          gap: theme.spacing.sm,
          alignItems: 'center',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.xs,
          }}
        >
          <AppIcon name="chevronUp" color="rgba(255,255,255,0.9)" size="sm" />
          <AppText
            variant="caption"
            color="#FFFFFF"
            style={{ textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6 }}
          >
            {t('snapCamera.swipeUpHint')}
          </AppText>
        </View>
        <AppText
          variant="label"
          color="#FFFFFF"
          style={{
            letterSpacing: 3,
            textShadowColor: 'rgba(0,0,0,0.6)',
            textShadowRadius: 6,
          }}
        >
          {'PHOTO'}
        </AppText>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            alignSelf: 'stretch',
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('snapCamera.openSnaps')}
            onPress={openSheet}
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              borderWidth: 2,
              borderColor: '#FFFFFF',
              backgroundColor: CIRCLE_BG,
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'visible',
            }}
          >
            {latestCapture ? (
              <Image
                source={{ uri: latestCapture.uri }}
                style={{ width: '100%', height: '100%', borderRadius: 14 }}
              />
            ) : (
              <PlayTileIcon name="image" size={26} color="#FFFFFF" />
            )}
            {captures.length > 1 ? (
              <View
                style={{
                  position: 'absolute',
                  top: -8,
                  right: -8,
                  minWidth: 22,
                  height: 22,
                  borderRadius: 11,
                  paddingHorizontal: 6,
                  backgroundColor: theme.colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppText variant="caption" color={theme.colors.onPrimary}>
                  {captures.length}
                </AppText>
              </View>
            ) : null}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('snapCapture.takePhoto')}
            accessibilityState={{ disabled: capturing }}
            disabled={capturing}
            onPress={() => {
              void takeSnap();
            }}
            style={{
              width: 76,
              height: 76,
              borderRadius: 38,
              borderWidth: 5,
              borderColor: '#FFFFFF',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                width: 62,
                height: 62,
                borderRadius: 31,
                backgroundColor: capturing
                  ? 'rgba(255,255,255,0.55)'
                  : '#FFFFFF',
              }}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('snapCamera.flipCamera')}
            onPress={() =>
              setPosition(current => (current === 'front' ? 'back' : 'front'))
            }
            style={{ ...circleButton, width: 56, height: 56, borderRadius: 28 }}
          >
            <AppIcon name="flip" color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Bottom page: your captures */}
      {sheetOpen ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            onPress={closeSheet}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.45)',
            }}
          />
          <Animated.View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: sheetHeight,
              transform: [{ translateY: sheetY }],
              backgroundColor: theme.colors.surface,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingHorizontal: theme.spacing.md,
              paddingBottom: insets.bottom + theme.spacing.md,
            }}
          >
            <View
              {...sheetDragResponder.panHandlers}
              style={{
                alignItems: 'center',
                paddingVertical: theme.spacing.sm,
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 5,
                  borderRadius: theme.radius.pill,
                  backgroundColor: theme.colors.border,
                }}
              />
            </View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: theme.spacing.sm,
              }}
            >
              <AppText variant="title">{t('snapCamera.yourSnaps')}</AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                onPress={closeSheet}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: theme.colors.surfaceElevated,
                }}
              >
                <AppIcon name="chevronDown" size="sm" />
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('snapCapture.choosePhoto')}
              onPress={() => {
                void pickFromGallery();
              }}
              style={{
                height: 64,
                borderRadius: theme.radius.lg,
                borderWidth: 1.5,
                borderStyle: 'dashed',
                borderColor: theme.colors.border,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: theme.spacing.sm,
                marginBottom: theme.spacing.md,
              }}
            >
              <PlayTileIcon name="image" size={24} />
              <AppText variant="label">{t('snapCapture.choosePhoto')}</AppText>
            </Pressable>
            {captures.length === 0 ? (
              <AppText
                color={theme.colors.textSecondary}
                align="center"
                style={{ marginTop: theme.spacing.lg }}
              >
                {t('snapCamera.noCaptures')}
              </AppText>
            ) : (
              <FlatList
                data={captures}
                numColumns={3}
                keyExtractor={item => item.id}
                columnWrapperStyle={{ gap: theme.spacing.sm }}
                contentContainerStyle={{ gap: theme.spacing.sm }}
                renderItem={({ item }) => (
                  <View style={{ flex: 1, aspectRatio: 1 }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('snapCamera.openSnap')}
                      onPress={() => openPreview(item)}
                      style={{ flex: 1 }}
                    >
                      <Image
                        source={{ uri: item.uri }}
                        style={{
                          width: '100%',
                          height: '100%',
                          borderRadius: theme.radius.lg,
                        }}
                      />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('snapCapture.removePhoto')}
                      onPress={() =>
                        setCaptures(previous =>
                          previous.filter(entry => entry.id !== item.id),
                        )
                      }
                      style={{
                        position: 'absolute',
                        top: 6,
                        right: 6,
                        width: 26,
                        height: 26,
                        borderRadius: 13,
                        backgroundColor: 'rgba(0,0,0,0.55)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <AppText variant="caption" color="#FFFFFF">
                        {'✕'}
                      </AppText>
                    </Pressable>
                  </View>
                )}
              />
            )}
          </Animated.View>
        </>
      ) : null}

      {/* Preview + send page */}
      {previewCapture ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: '#000000',
          }}
        >
          <Image
            source={{ uri: previewCapture.uri }}
            resizeMode="cover"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: insets.top + theme.spacing.sm,
              left: theme.spacing.md,
              right: theme.spacing.md,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              onPress={closePreview}
              style={circleButton}
            >
              <AppIcon name="close" color="#FFFFFF" />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('snapCapture.removePhoto')}
              onPress={discardPreview}
              style={{
                ...circleButton,
                width: 'auto',
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.pill,
              }}
            >
              <AppText variant="label" color="#FFFFFF">
                {t('snapCapture.removePhoto')}
              </AppText>
            </Pressable>
          </View>

          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              paddingHorizontal: theme.spacing.md,
              paddingBottom: insets.bottom + theme.spacing.md,
              gap: theme.spacing.sm,
            }}
          >
            {recording ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.sm,
                  backgroundColor: CIRCLE_BG,
                  borderRadius: theme.radius.pill,
                  paddingVertical: theme.spacing.sm,
                  paddingHorizontal: theme.spacing.md,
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
                  color="#FFFFFF"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatRecordClock(recordElapsedMs)}
                </AppText>
                <View style={{ flex: 1 }} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('voiceSticker.stopButton')}
                  onPress={() => {
                    void stopVoice();
                  }}
                  style={{
                    minHeight: 40,
                    paddingHorizontal: theme.spacing.md,
                    borderRadius: 20,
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
                    void cancelVoice();
                  }}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: CIRCLE_BG,
                  }}
                >
                  <AppText color="#FFFFFF">{'✕'}</AppText>
                </Pressable>
              </View>
            ) : (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.sm,
                }}
              >
                <TextInput
                  value={caption}
                  onChangeText={setCaption}
                  placeholder={t('snapCapture.captionPlaceholder')}
                  placeholderTextColor="rgba(255,255,255,0.7)"
                  maxLength={200}
                  style={{
                    flex: 1,
                    height: 48,
                    borderRadius: 24,
                    paddingHorizontal: theme.spacing.md,
                    backgroundColor: CIRCLE_BG,
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.35)',
                    color: '#FFFFFF',
                  }}
                />
                {voiceClip ? null : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('snapCapture.addVoice')}
                    onPress={() => {
                      void startVoice();
                    }}
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: CIRCLE_BG,
                      borderWidth: 1,
                      borderColor: 'rgba(255,255,255,0.35)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <AppText style={{ fontSize: 19 }}>{'🎙'}</AppText>
                  </Pressable>
                )}
              </View>
            )}
            {voiceClip ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.sm,
                  backgroundColor: CIRCLE_BG,
                  borderRadius: theme.radius.pill,
                  padding: theme.spacing.xs,
                }}
              >
                <SnapVoicePill
                  uri={voiceClip.uri}
                  durationMs={voiceClip.durationMs}
                  waveform={voiceClip.waveform}
                  inkColor="#FFFFFF"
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
                    backgroundColor: 'rgba(255,255,255,0.2)',
                  }}
                >
                  <AppText color="#FFFFFF">{'✕'}</AppText>
                </Pressable>
              </View>
            ) : null}
            <AppButton
              label={t('snapCamera.sendTo', { partner: displayPartner })}
              disabled={sending || recording}
              onPress={() => {
                void sendSnap();
              }}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}
