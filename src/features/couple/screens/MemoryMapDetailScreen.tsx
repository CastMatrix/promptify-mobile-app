import { useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import {
  AppButton,
  AppErrorState,
  AppText,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import { uploadSnapMedia } from '../api/coupleApi';
import {
  addMapMemoryMedia,
  deleteMapMemory,
  updateMapMemory,
} from '../api/memoryMapApi';
import { pickMemoryMedia } from '../media/pickMemoryMedia';
import { useMapMemory } from '../hooks/useMemoryMap';
import { MAP_VISIBILITIES } from '../model/memoryMap';
import { formatCoord } from '../model/memoryMapMath';
import { SnapVoicePill } from '../components/SnapVoicePill';
import {
  voiceRecorder,
  VOICE_CONTENT_TYPE,
} from '../../vinyl/audio/voiceRecorder';

export function MemoryMapDetailScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const { confirm } = useConfirm();
  const client = useQueryClient();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const route = useRoute<RouteProp<CoupleStackParamList, 'MemoryMapDetail'>>();
  const detail = useMapMemory(route.params.memoryId);
  const memory = detail.data;
  const [recording, setRecording] = useState(false);

  const refresh = async () => {
    await client.invalidateQueries({ queryKey: ['couple', 'memory-map'] });
  };

  if (detail.isLoading) {
    return (
      <PlayFrame kicker={t('memoryMap.kicker')} title={t('memoryMap.title')}>
        <AppText>{t('memoryMap.loading')}</AppText>
      </PlayFrame>
    );
  }
  if (detail.isError || !memory) {
    return (
      <PlayFrame kicker={t('memoryMap.kicker')} title={t('memoryMap.title')}>
        <AppErrorState
          title={t('memoryMap.errorTitle')}
          message={
            detail.error instanceof AppError
              ? toUserMessage(detail.error)
              : t('errors.notFound')
          }
        />
      </PlayFrame>
    );
  }

  return (
    <PlayFrame kicker={t('memoryMap.kicker')} title={memory.title}>
      <ScrollView
        contentContainerStyle={{ gap: theme.spacing.md, paddingBottom: 40 }}
      >
        {memory.coverUrl ? (
          <Image
            source={{ uri: memory.coverUrl }}
            style={{
              width: '100%',
              height: 240,
              borderRadius: theme.radius.xl,
            }}
          />
        ) : null}
        <AppText color={theme.colors.textSecondary}>
          {t(`memoryMap.ownership.${memory.ownership}`)} ·{' '}
          {t(`memoryMap.visibility.${memory.visibility}`)}
        </AppText>
        <AppText>{memory.memoryDate}</AppText>
        {memory.placeName || memory.city ? (
          <AppText>
            {[memory.placeName, memory.city, memory.country]
              .filter(Boolean)
              .join(', ')}
          </AppText>
        ) : null}
        {memory.latitude !== null && memory.longitude !== null ? (
          <AppText color={theme.colors.textSecondary}>
            {formatCoord(memory.latitude, memory.longitude)}
          </AppText>
        ) : null}
        {memory.description ? <AppText>{memory.description}</AppText> : null}
        {memory.voiceUrl ? (
          <SnapVoicePill
            uri={memory.voiceUrl}
            durationMs={memory.voiceDurationMs ?? 0}
            waveform={[]}
          />
        ) : null}
        <ScrollView horizontal>
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            {memory.media.map(item =>
              item.url ? (
                <Image
                  key={item.id}
                  source={{ uri: item.url }}
                  style={{ width: 88, height: 88, borderRadius: 12 }}
                />
              ) : null,
            )}
          </View>
        </ScrollView>
        {memory.related.length > 0 ? (
          <SoftCard>
            <AppText variant="label">{t('memoryMap.related')}</AppText>
            {memory.related.map(item => (
              <AppButton
                key={item.id}
                label={item.title}
                variant="ghost"
                onPress={() =>
                  navigation.push('MemoryMapDetail', { memoryId: item.id })
                }
              />
            ))}
          </SoftCard>
        ) : null}
        {memory.canEdit ? (
          <>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: theme.spacing.sm,
              }}
            >
              {MAP_VISIBILITIES.map(option => (
                <AppButton
                  key={option}
                  label={t(`memoryMap.visibility.${option}`)}
                  variant={memory.visibility === option ? 'primary' : 'outline'}
                  fullWidth={false}
                  onPress={() => {
                    updateMapMemory(memory.id, { visibility: option })
                      .then(refresh)
                      .catch(error =>
                        toast.show(
                          error instanceof AppError
                            ? toUserMessage(error)
                            : t('errors.generic'),
                        ),
                      );
                  }}
                />
              ))}
            </View>
            <AppButton
              label={
                recording
                  ? t('memoryMap.stopVoice')
                  : t('memoryMap.recordVoice')
              }
              variant="outline"
              onPress={() => {
                if (recording) {
                  void voiceRecorder
                    .stop()
                    .then(async clip => {
                      setRecording(false);
                      if (clip.durationMs < 800) {
                        return;
                      }
                      const voiceMediaKey = await uploadSnapMedia({
                        fileUri: clip.uri,
                        contentType: VOICE_CONTENT_TYPE,
                        purpose: 'voice-note',
                      });
                      await updateMapMemory(memory.id, {
                        voiceMediaKey,
                        voiceDurationMs: clip.durationMs,
                      });
                      await refresh();
                    })
                    .catch(error => {
                      setRecording(false);
                      toast.show(
                        error instanceof AppError
                          ? toUserMessage(error)
                          : t('errors.voiceRecordFailed'),
                      );
                    });
                  return;
                }
                void voiceRecorder
                  .start(() => undefined)
                  .then(() => setRecording(true))
                  .catch(() => toast.show(t('errors.voiceRecordFailed')));
              }}
            />
            <AppButton
              label={t('memoryMap.addPhoto')}
              variant="outline"
              onPress={() => {
                pickMemoryMedia(3)
                  .then(async files => {
                    const media = [];
                    for (const file of files) {
                      const mediaKey = await uploadSnapMedia({
                        fileUri: file.uri,
                        contentType: file.contentType,
                        purpose:
                          file.mediaType === 'video'
                            ? 'capsule-video'
                            : 'snap-photo',
                      });
                      media.push({
                        mediaKey,
                        mediaType: file.mediaType,
                        capturedAt: file.exif.capturedAt ?? undefined,
                        metadataAvailable: file.exif.metadataAvailable,
                      });
                    }
                    if (media.length > 0) {
                      await addMapMemoryMedia(memory.id, media);
                      await refresh();
                    }
                  })
                  .catch(error =>
                    toast.show(
                      error instanceof AppError
                        ? toUserMessage(error)
                        : t('errors.generic'),
                    ),
                  );
              }}
            />
            <AppButton
              label={t('memoryMap.delete')}
              variant="danger"
              onPress={() => {
                confirm({
                  title: t('memoryMap.delete'),
                  message: t('memoryMap.deleteConfirm'),
                })
                  .then(ok => {
                    if (!ok) {
                      return;
                    }
                    return deleteMapMemory(memory.id).then(() => {
                      void refresh();
                      navigation.goBack();
                    });
                  })
                  .catch(error =>
                    toast.show(
                      error instanceof AppError
                        ? toUserMessage(error)
                        : t('errors.generic'),
                    ),
                  );
              }}
            />
          </>
        ) : null}
      </ScrollView>
    </PlayFrame>
  );
}
