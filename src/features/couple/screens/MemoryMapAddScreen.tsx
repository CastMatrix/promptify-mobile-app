import { useMemo, useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';

import {
  AppButton,
  AppDatePicker,
  AppInput,
  AppText,
  AppTextArea,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { PlayFrame } from '../components/PlayFrame';
import { MemoryMapCanvas } from '../components/MemoryMapCanvas';
import { uploadSnapMedia } from '../api/coupleApi';
import {
  createMapMemory,
  reverseMapPlace,
  searchMapPlaces,
} from '../api/memoryMapApi';
import {
  pickMemoryMedia,
  type PickedMemoryMedia,
} from '../media/pickMemoryMedia';
import {
  MAP_VISIBILITIES,
  type MapLocationSource,
  type MapVisibility,
  type PlaceHit,
} from '../model/memoryMap';
import {
  formatCoord,
  metersBetween,
  type MapCamera,
} from '../model/memoryMapMath';
import {
  voiceRecorder,
  VOICE_CONTENT_TYPE,
} from '../../vinyl/audio/voiceRecorder';
import { SnapVoicePill } from '../components/SnapVoicePill';

export function MemoryMapAddScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const navigation = useNavigation();
  const client = useQueryClient();
  const [files, setFiles] = useState<PickedMemoryMedia[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<MapVisibility>('private');
  const [memoryDate, setMemoryDate] = useState(new Date());
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [place, setPlace] = useState<PlaceHit | null>(null);
  const [source, setSource] = useState<MapLocationSource | null>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [saving, setSaving] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceClip, setVoiceClip] = useState<{
    uri: string;
    durationMs: number;
  } | null>(null);
  const gpsFound = files.some(file => file.exif.hasGps);
  const gpsFiles = files.filter(
    file => file.exif.latitude != null && file.exif.longitude != null,
  );
  const locationConflict =
    gpsFiles.length > 1 &&
    gpsFiles.some(
      file =>
        metersBetween(
          {
            latitude: gpsFiles[0]!.exif.latitude!,
            longitude: gpsFiles[0]!.exif.longitude!,
          },
          {
            latitude: file.exif.latitude!,
            longitude: file.exif.longitude!,
          },
        ) > 120,
    );
  const camera: MapCamera = useMemo(
    () => ({
      latitude: latitude ?? 20.5937,
      longitude: longitude ?? 78.9629,
      zoom: latitude ? 12 : 4,
    }),
    [latitude, longitude],
  );

  const applyPlace = async (
    nextLat: number,
    nextLon: number,
    nextSource: MapLocationSource,
  ) => {
    setLatitude(nextLat);
    setLongitude(nextLon);
    setSource(nextSource);
    try {
      const resolved = await reverseMapPlace(nextLat, nextLon);
      setPlace(resolved);
    } catch {
      setPlace(null);
    }
  };

  const chooseFiles = async () => {
    try {
      const picked = await pickMemoryMedia(6);
      if (picked.length === 0) {
        return;
      }
      setFiles(picked);
      const firstGps = picked.find(file => file.exif.hasGps);
      const captured = picked.find(file => file.exif.capturedAt)?.exif
        .capturedAt;
      if (captured) {
        setMemoryDate(new Date(captured));
      }
      if (firstGps?.exif.latitude != null && firstGps.exif.longitude != null) {
        await applyPlace(
          firstGps.exif.latitude,
          firstGps.exif.longitude,
          'photo_exif',
        );
      }
    } catch (error) {
      toast.show(
        error instanceof AppError ? toUserMessage(error) : t('errors.generic'),
      );
    }
  };

  const save = async () => {
    if (!title.trim()) {
      toast.show(t('memoryMap.needTitle'));
      return;
    }
    setSaving(true);
    try {
      const media = [];
      for (const file of files) {
        const mediaKey = await uploadSnapMedia({
          fileUri: file.uri,
          contentType: file.contentType,
          purpose: file.mediaType === 'video' ? 'capsule-video' : 'snap-photo',
        });
        media.push({
          mediaKey,
          mediaType: file.mediaType,
          capturedAt: file.exif.capturedAt ?? undefined,
          latitude: file.exif.latitude ?? undefined,
          longitude: file.exif.longitude ?? undefined,
          metadataAvailable: file.exif.metadataAvailable,
        });
      }
      let voiceMediaKey: string | undefined;
      if (voiceClip) {
        voiceMediaKey = await uploadSnapMedia({
          fileUri: voiceClip.uri,
          contentType: VOICE_CONTENT_TYPE,
          purpose: 'voice-note',
        });
      }
      await createMapMemory({
        title: title.trim(),
        description: description.trim() || undefined,
        visibility,
        memoryDate: memoryDate.toISOString().slice(0, 10),
        capturedAt: files[0]?.exif.capturedAt ?? undefined,
        latitude,
        longitude,
        altitude: files[0]?.exif.altitude ?? undefined,
        placeName: place?.placeName ?? undefined,
        formattedAddress: place?.formattedAddress ?? undefined,
        city: place?.city ?? undefined,
        region: place?.region ?? undefined,
        country: place?.country ?? undefined,
        locationSource: source ?? undefined,
        media,
        voiceMediaKey,
        voiceDurationMs: voiceClip?.durationMs,
      });
      await client.invalidateQueries({ queryKey: ['couple', 'memory-map'] });
      navigation.goBack();
    } catch (error) {
      toast.show(
        error instanceof AppError ? toUserMessage(error) : t('errors.generic'),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <PlayFrame kicker={t('memoryMap.kicker')} title={t('memoryMap.add')}>
      <ScrollView
        contentContainerStyle={{ gap: theme.spacing.md, paddingBottom: 40 }}
      >
        <AppButton
          label={t('memoryMap.pickMedia')}
          onPress={() => void chooseFiles()}
        />
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: theme.spacing.sm,
          }}
        >
          {files.map(file => (
            <Image
              key={file.uri}
              source={{ uri: file.uri }}
              style={{ width: 72, height: 72, borderRadius: 12 }}
            />
          ))}
        </View>
        {files.length > 0 && !gpsFound ? (
          <AppText color={theme.colors.textSecondary}>
            {t('memoryMap.noGps')}
          </AppText>
        ) : null}
        {locationConflict ? (
          <AppText color={theme.colors.textSecondary}>
            {t('memoryMap.locationConflict')}
          </AppText>
        ) : null}
        {latitude !== null && longitude !== null ? (
          <View style={{ gap: theme.spacing.xs }}>
            <AppText variant="label">
              {source === 'photo_exif'
                ? t('memoryMap.locationDetected')
                : t('memoryMap.locationChosen')}
            </AppText>
            <AppText>
              {[place?.placeName, place?.city, place?.country]
                .filter(Boolean)
                .join(', ') || t('memoryMap.unknownPlace')}
            </AppText>
            <AppText color={theme.colors.textSecondary}>
              {formatCoord(latitude, longitude)}
            </AppText>
            <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
              <AppButton
                label={t('memoryMap.confirmLocation')}
                variant="outline"
                fullWidth={false}
                onPress={() => undefined}
              />
              <AppButton
                label={t('memoryMap.removeLocation')}
                variant="ghost"
                fullWidth={false}
                onPress={() => {
                  setLatitude(null);
                  setLongitude(null);
                  setPlace(null);
                  setSource(null);
                }}
              />
            </View>
          </View>
        ) : null}
        <AppInput
          label={t('memoryMap.searchPlace')}
          value={query}
          onChangeText={setQuery}
        />
        <AppButton
          label={t('memoryMap.search')}
          variant="outline"
          onPress={() => {
            searchMapPlaces(query)
              .then(setHits)
              .catch(error =>
                toast.show(
                  error instanceof AppError
                    ? toUserMessage(error)
                    : t('errors.generic'),
                ),
              );
          }}
        />
        {hits.map(hit => (
          <AppButton
            key={`${hit.latitude}-${hit.longitude}-${hit.placeName}`}
            label={
              hit.placeName ??
              hit.formattedAddress ??
              formatCoord(hit.latitude, hit.longitude)
            }
            variant="ghost"
            onPress={() => {
              setHits([]);
              setPlace(hit);
              void applyPlace(hit.latitude, hit.longitude, 'manual_selection');
            }}
          />
        ))}
        <View
          style={{
            height: 220,
            borderRadius: theme.radius.xl,
            overflow: 'hidden',
          }}
        >
          <MemoryMapCanvas
            memories={
              latitude !== null && longitude !== null
                ? [
                    {
                      id: 'draft',
                      title,
                      description: null,
                      visibility,
                      ownership: 'mine',
                      mine: true,
                      canEdit: true,
                      memoryDate: memoryDate.toISOString().slice(0, 10),
                      capturedAt: null,
                      latitude,
                      longitude,
                      altitude: null,
                      placeName: place?.placeName ?? null,
                      formattedAddress: place?.formattedAddress ?? null,
                      city: place?.city ?? null,
                      region: place?.region ?? null,
                      country: place?.country ?? null,
                      locationSource: source,
                      collection: null,
                      coverUrl: files[0]?.uri ?? null,
                      media: [],
                      voiceUrl: null,
                      voiceDurationMs: null,
                      createdAt: '',
                      updatedAt: '',
                    },
                  ]
                : []
            }
            camera={camera}
            onCamera={() => undefined}
            onPressMemory={() => undefined}
            onLongPress={(lat, lon) => {
              void applyPlace(lat, lon, 'manual_selection');
            }}
          />
        </View>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('memoryMap.tapMap')}
        </AppText>
        <AppInput
          label={t('common.title')}
          value={title}
          onChangeText={setTitle}
        />
        <AppTextArea
          label={t('memoryMap.note')}
          value={description}
          onChangeText={setDescription}
        />
        <AppDatePicker
          label={t('memoryMap.date')}
          value={memoryDate}
          onChange={setMemoryDate}
        />
        {voiceClip ? (
          <SnapVoicePill
            uri={voiceClip.uri}
            durationMs={voiceClip.durationMs}
            waveform={[]}
          />
        ) : null}
        <AppButton
          label={
            recording
              ? t('memoryMap.stopVoice')
              : voiceClip
              ? t('memoryMap.removeVoice')
              : t('memoryMap.recordVoice')
          }
          variant="outline"
          onPress={() => {
            if (recording) {
              void voiceRecorder
                .stop()
                .then(clip => {
                  setRecording(false);
                  if (clip.durationMs >= 800) {
                    setVoiceClip(clip);
                  }
                })
                .catch(() => {
                  setRecording(false);
                  toast.show(t('errors.voiceRecordFailed'));
                });
              return;
            }
            if (voiceClip) {
              setVoiceClip(null);
              return;
            }
            void voiceRecorder
              .start(() => undefined)
              .then(() => setRecording(true))
              .catch(() => toast.show(t('errors.voiceRecordFailed')));
          }}
        />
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
              variant={visibility === option ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => setVisibility(option)}
            />
          ))}
        </View>
        <AppButton
          label={saving ? t('common.loading') : t('common.save')}
          onPress={() => void save()}
        />
      </ScrollView>
    </PlayFrame>
  );
}
