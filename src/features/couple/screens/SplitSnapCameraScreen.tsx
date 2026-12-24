import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  usePhotoOutput,
  usePreviewOutput,
} from 'react-native-vision-camera';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import {
  AppButton,
  AppText,
  useToast,
} from '../../../design-system/components';
import { AppIcon } from '../../../design-system/components/AppIcon';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { uploadSnapPhoto } from '../api/coupleApi';
import { submitSplitSnap } from '../api/splitSnapApi';
import { splitSnapKeys } from '../hooks/useSplitSnap';

type CaptureStep = 'back' | 'front' | 'preview';

function fileUri(path: string): string {
  return path.startsWith('file://') ? path : `file://${path}`;
}

/**
 * Dual capture for split-snap: rear camera first (what you see), then the
 * front selfie, then a preview that uploads both photos and posts them.
 */
export function SplitSnapCameraScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const queryClient = useQueryClient();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();

  const permission = useCameraPermission();
  const [step, setStep] = useState<CaptureStep>('back');
  const position = step === 'front' ? 'front' : 'back';
  const device = useCameraDevice(position);
  const photoOutput = usePhotoOutput({
    targetResolution: { width: 1600, height: 1600 },
    containerFormat: 'jpeg',
    quality: 0.85,
  });
  const previewOutput = usePreviewOutput();

  const [backUri, setBackUri] = useState<string | null>(null);
  const [frontUri, setFrontUri] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [sending, setSending] = useState(false);
  const [cameraError, setCameraError] = useState(false);

  useEffect(() => {
    if (!permission.hasPermission && permission.canRequestPermission) {
      void permission.requestPermission();
    }
  }, [permission.hasPermission, permission.canRequestPermission, permission]);

  const takePhoto = async () => {
    if (capturing || step === 'preview') {
      return;
    }
    setCapturing(true);
    try {
      const file = await photoOutput.capturePhotoToFile(
        { flashMode: 'off' },
        {},
      );
      const uri = fileUri(file.filePath);
      if (step === 'back') {
        setBackUri(uri);
        setStep('front');
      } else {
        setFrontUri(uri);
        setStep('preview');
      }
    } catch {
      toast.show(t('errors.snapPhotoFailed'));
    } finally {
      setCapturing(false);
    }
  };

  const retake = () => {
    setBackUri(null);
    setFrontUri(null);
    setStep('back');
  };

  const send = async () => {
    if (!backUri || !frontUri || sending) {
      return;
    }
    setSending(true);
    try {
      const backKey = await uploadSnapPhoto({
        fileUri: backUri,
        contentType: 'image/jpeg',
      });
      const frontKey = await uploadSnapPhoto({
        fileUri: frontUri,
        contentType: 'image/jpeg',
      });
      const view = await submitSplitSnap({ frontKey, backKey });
      queryClient.setQueryData(splitSnapKeys.view, view);
      navigation.goBack();
    } catch (error) {
      toast.show(
        error instanceof AppError
          ? toUserMessage(error)
          : t('splitSnap.errorFallback'),
      );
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
          {t('splitSnap.cameraPermissionBody')}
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

  if (step === 'preview' && backUri && frontUri) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#000000',
          paddingTop: insets.top + theme.spacing.md,
          paddingHorizontal: theme.spacing.md,
          paddingBottom: insets.bottom + theme.spacing.md,
          gap: theme.spacing.md,
        }}
      >
        <AppText variant="title" color="#FFFFFF">
          {t('splitSnap.previewTitle')}
        </AppText>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm, flex: 1 }}>
          <Image
            source={{ uri: backUri }}
            style={{ flex: 1, borderRadius: theme.radius.lg }}
          />
          <Image
            source={{ uri: frontUri }}
            style={{ flex: 1, borderRadius: theme.radius.lg }}
          />
        </View>
        <AppButton
          label={t('splitSnap.sendButton')}
          disabled={sending}
          onPress={() => {
            void send();
          }}
        />
        <AppButton
          label={t('snapCapture.retake')}
          variant="ghost"
          disabled={sending}
          onPress={retake}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      <Camera
        isActive={isFocused && step !== 'preview'}
        device={device ?? position}
        outputs={[photoOutput, previewOutput]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        resizeMode="cover"
        onStarted={() => setCameraError(false)}
        onError={error => {
          console.warn('[SplitSnapCamera] camera session error', error);
          setCameraError(true);
        }}
      />
      {cameraError ? (
        <View
          pointerEvents="none"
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
      <View
        style={{
          position: 'absolute',
          top: insets.top + theme.spacing.sm,
          left: theme.spacing.md,
          right: theme.spacing.md,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={() => navigation.goBack()}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: 'rgba(0,0,0,0.45)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppIcon name="close" color="#FFFFFF" />
        </Pressable>
        <AppText color="#FFFFFF">
          {step === 'back'
            ? t('splitSnap.captureBackHint')
            : t('splitSnap.captureFrontHint')}
        </AppText>
      </View>
      <View
        style={{
          position: 'absolute',
          bottom: insets.bottom + theme.spacing.lg,
          left: 0,
          right: 0,
          alignItems: 'center',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            step === 'back' ? t('splitSnap.rearA11y') : t('splitSnap.frontA11y')
          }
          disabled={capturing}
          onPress={() => {
            void takePhoto();
          }}
          style={{
            width: 76,
            height: 76,
            borderRadius: 38,
            borderWidth: 4,
            borderColor: '#FFFFFF',
            backgroundColor: capturing ? 'rgba(255,255,255,0.4)' : '#FFFFFF',
          }}
        />
      </View>
    </View>
  );
}
