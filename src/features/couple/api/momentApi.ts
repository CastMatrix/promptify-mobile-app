import { apiClient } from '../../../core/api/apiClient';
import { apiContract, fillPath } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import { absoluteUrl } from '../../vinyl/api/vinylApi';
import {
  readMomentsView,
  type MomentCategory,
  type MomentMediaType,
  type MomentsView,
  type MomentTemplate,
} from '../model/moment';

export interface CreateMomentInput {
  emoji: string;
  title: string;
  note?: string;
  occasionRef: string;
  occasionLabel: string;
  occurredAt: string;
  category: MomentCategory;
  template: MomentTemplate;
  locationName?: string;
  latitude?: number | null;
  longitude?: number | null;
  capturedAt?: string | null;
  locationSource?:
    | 'photo_exif'
    | 'manual_selection'
    | 'current_location'
    | null;
  stickers: string[];
  media: {
    mediaKey: string;
    mediaType: MomentMediaType;
    capturedAt?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  }[];
}

export interface MomentResponseInput {
  momentId: string;
  favorite?: boolean;
  reaction?: string | null;
  comment?: string | null;
}

/** Local storage hands out relative media paths; images need full URLs. */
export function readMoments(payload: unknown): MomentsView {
  const view = readMomentsView(payload);
  return {
    ...view,
    moments: view.moments.map(moment => ({
      ...moment,
      mediaUrl: moment.mediaUrl ? absoluteUrl(moment.mediaUrl) : null,
      media: moment.media.map(item => ({
        ...item,
        url: absoluteUrl(item.url),
      })),
    })),
  };
}

/** Every mutation answers with the caller's fresh shared vault view. */

export async function fetchMoments(): Promise<MomentsView> {
  const response = await apiClient.get(apiContract.couples.momentsList.path);
  return readMoments(readSuccessData(response.data));
}

export async function createMoment(
  input: CreateMomentInput,
): Promise<MomentsView> {
  const response = await apiClient.post(
    apiContract.couples.momentCreate.path,
    input,
  );
  return readMoments(readSuccessData(response.data));
}

/** Saves only the caller's own favourite, reaction or comment. */
export async function respondToMoment({
  momentId,
  ...patch
}: MomentResponseInput): Promise<MomentsView> {
  const response = await apiClient.put(
    fillPath(apiContract.couples.momentRespond.path, { momentId }),
    patch,
  );
  return readMoments(readSuccessData(response.data));
}

export async function deleteMoment(momentId: string): Promise<MomentsView> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.momentDelete.path, { momentId }),
  );
  return readMoments(readSuccessData(response.data));
}

export async function createCustomOccasion(input: {
  emoji: string;
  label: string;
}): Promise<MomentsView> {
  const response = await apiClient.post(
    apiContract.couples.occasionCreate.path,
    input,
  );
  return readMoments(readSuccessData(response.data));
}

export async function deleteCustomOccasion(
  occasionId: string,
): Promise<MomentsView> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.occasionDelete.path, { occasionId }),
  );
  return readMoments(readSuccessData(response.data));
}
