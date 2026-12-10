import { launchImageLibrary } from 'react-native-image-picker';

import { AppError } from '../../../core/errors/AppError';

export interface PickedPhoto {
  uri: string;
  contentType: string;
}

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];

/** Resized on the phone so a label or surprise photo stays well under the upload limit. */
export async function pickPhoto(): Promise<PickedPhoto | null> {
  const result = await launchImageLibrary({
    mediaType: 'photo',
    selectionLimit: 1,
    maxWidth: 1600,
    maxHeight: 1600,
    quality: 0.8,
    restrictMimeTypes: ACCEPTED,
  });
  if (result.didCancel) {
    return null;
  }
  if (result.errorCode) {
    throw new AppError(
      'photo_picker',
      result.errorCode === 'permission'
        ? 'Allow photo access in Settings to add a picture.'
        : 'That photo could not be opened. Try another one.',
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
