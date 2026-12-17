import { launchImageLibrary } from 'react-native-image-picker';

import { AppError } from '../../../core/errors/AppError';

export interface PickedVideo {
  uri: string;
  contentType: string;
  fileName: string | null;
}

const ACCEPTED = ['video/mp4', 'video/quicktime', 'video/webm'];

/** Videos longer than this stay home — capsules are meant to be short. */
const MAX_DURATION_SECONDS = 300;

/** Pick one short video from the gallery for a time capsule. */
export async function pickVideo(): Promise<PickedVideo | null> {
  const result = await launchImageLibrary({
    mediaType: 'video',
    selectionLimit: 1,
    quality: 0.8,
    videoQuality: 'high',
  });
  if (result.didCancel) {
    return null;
  }
  if (result.errorCode) {
    throw new AppError(
      'video_picker',
      result.errorCode === 'permission'
        ? 'Allow photo access in Settings to add a video.'
        : 'That video could not be opened. Try another one.',
    );
  }
  const asset = result.assets?.[0];
  if (!asset?.uri) {
    return null;
  }
  if (
    typeof asset.duration === 'number' &&
    asset.duration > MAX_DURATION_SECONDS
  ) {
    throw new AppError(
      'video_too_long',
      'Please pick a shorter video — under 5 minutes.',
    );
  }
  const contentType =
    asset.type && ACCEPTED.includes(asset.type) ? asset.type : 'video/mp4';
  return { uri: asset.uri, contentType, fileName: asset.fileName ?? null };
}
