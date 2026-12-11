import { PermissionsAndroid, Platform } from 'react-native';
import { launchCamera } from 'react-native-image-picker';

import { AppError } from '../../../core/errors/AppError';

export interface SnapPhoto {
  uri: string;
  contentType: string;
}

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];

/** Front-camera capture, resized on the phone so sends stay under the upload limit. */
export async function captureSnapPhoto(): Promise<SnapPhoto | null> {
  if (Platform.OS === 'android') {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
      {
        title: 'Camera access',
        message: 'Promptify uses the camera to capture snaps for your partner.',
        buttonPositive: 'OK',
      },
    );
    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
      throw new AppError(
        'photo_picker',
        'Allow camera access in Settings to take a snap.',
      );
    }
  }
  const result = await launchCamera({
    mediaType: 'photo',
    cameraType: 'front',
    maxWidth: 1600,
    maxHeight: 1600,
    quality: 0.8,
    saveToPhotos: false,
  });
  if (result.didCancel) {
    return null;
  }
  if (result.errorCode) {
    throw new AppError(
      'photo_picker',
      result.errorCode === 'permission'
        ? 'Allow camera access in Settings to take a snap.'
        : 'That photo could not be captured. Try again.',
    );
  }
  const asset = result.assets?.[0];
  if (!asset?.uri) {
    return null;
  }
  const contentType =
    asset.type && ACCEPTED.includes(asset.type) ? asset.type : 'image/jpeg';
  return { uri: asset.uri, contentType };
}
