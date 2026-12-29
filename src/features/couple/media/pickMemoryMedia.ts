import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';

import { AppError } from '../../../core/errors/AppError';
import { readPhotoExif, type PhotoExif } from './photoExif';

type NativePhotoExif = {
  readOriginalGps: (
    uri: string | null,
    fileName: string | null,
    fileSize: number,
  ) => Promise<{ latitude: number; longitude: number } | null>;
};

const nativePhotoExif = NativeModules.PhotoExifModule as
  | NativePhotoExif
  | undefined;

export interface PickedMemoryMedia {
  uri: string;
  contentType: string;
  mediaType: 'photo' | 'video';
  exif: PhotoExif;
}

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
const VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];

/**
 * Android redacts EXIF GPS for apps that only hold a Photo Picker grant.
 * Location metadata is only readable when the app also holds media access
 * (READ_MEDIA_* on Android 13+, storage before that) together with
 * ACCESS_MEDIA_LOCATION — requesting all of them keeps photo GPS intact.
 * Denial is fine: the picker still works, photos just arrive without GPS.
 */
async function allowMediaLocation(): Promise<void> {
  if (Platform.OS !== 'android' || Platform.Version < 29) {
    return;
  }
  try {
    const mediaPermission =
      Platform.Version >= 33
        ? ([
            'android.permission.READ_MEDIA_IMAGES',
            'android.permission.READ_MEDIA_VIDEO',
          ] as const)
        : (['android.permission.READ_EXTERNAL_STORAGE'] as const);
    await PermissionsAndroid.requestMultiple([
      ...mediaPermission,
      'android.permission.ACCESS_MEDIA_LOCATION',
    ]);
  } catch {
    // Missing GPS metadata falls back to manual location.
  }
}

/** Original files so EXIF GPS is still present; resize would strip it. */
export async function pickMemoryMedia(
  limit: number = 6,
  needsLocation: boolean = true,
): Promise<PickedMemoryMedia[]> {
  if (needsLocation) {
    await allowMediaLocation();
  }
  const result = await launchImageLibrary({
    mediaType: 'mixed',
    selectionLimit: limit,
    includeExtra: true,
    assetRepresentationMode: 'current',
  });
  if (result.didCancel) {
    return [];
  }
  if (result.errorCode) {
    throw new AppError(
      'photo_picker',
      result.errorCode === 'permission'
        ? 'Allow photo access in Settings to add a memory.'
        : 'Those files could not be opened. Try others.',
    );
  }
  const picked: PickedMemoryMedia[] = [];
  for (const asset of result.assets ?? []) {
    if (!asset.uri) {
      continue;
    }
    const type = asset.type ?? 'image/jpeg';
    const video = VIDEO_TYPES.includes(type) || type.startsWith('video/');
    const contentType = video
      ? VIDEO_TYPES.includes(type)
        ? type
        : 'video/mp4'
      : PHOTO_TYPES.includes(type)
      ? type
      : 'image/jpeg';
    let exif = video
      ? {
          latitude: null,
          longitude: null,
          altitude: null,
          capturedAt: asset.timestamp ?? null,
          width: asset.width ?? null,
          height: asset.height ?? null,
          hasGps: false,
          metadataAvailable: Boolean(asset.timestamp),
        }
      : await readPhotoExif(asset.uri);
    if (
      !video &&
      !exif.hasGps &&
      Platform.OS === 'android' &&
      nativePhotoExif?.readOriginalGps
    ) {
      try {
        const original = await nativePhotoExif.readOriginalGps(
          asset.originalPath ?? asset.uri ?? null,
          asset.fileName ?? null,
          asset.fileSize ?? 0,
        );
        if (original) {
          exif = {
            ...exif,
            latitude: original.latitude,
            longitude: original.longitude,
            hasGps: true,
            metadataAvailable: true,
          };
        }
      } catch {
        // Fall back to manual place search.
      }
    }
    picked.push({
      uri: asset.uri,
      contentType,
      mediaType: video ? 'video' : 'photo',
      exif: {
        ...exif,
        capturedAt: exif.capturedAt ?? asset.timestamp ?? null,
        width: exif.width ?? asset.width ?? null,
        height: exif.height ?? asset.height ?? null,
      },
    });
  }
  return picked;
}
