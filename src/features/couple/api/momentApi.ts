import { apiClient } from '../../../core/api/apiClient';
import { apiContract, fillPath } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import {
  readMomentsView,
  type MomentMediaType,
  type MomentsView,
} from '../model/moment';

export interface CreateMomentInput {
  emoji: string;
  title: string;
  note?: string;
  occasionRef: string;
  occasionLabel: string;
  occurredAt: string;
  mediaType?: MomentMediaType;
  mediaKey?: string;
}

/** Every mutation answers with the caller's fresh shared vault view. */

export async function fetchMoments(): Promise<MomentsView> {
  const response = await apiClient.get(apiContract.couples.momentsList.path);
  return readMomentsView(readSuccessData(response.data));
}

export async function createMoment(
  input: CreateMomentInput,
): Promise<MomentsView> {
  const response = await apiClient.post(
    apiContract.couples.momentCreate.path,
    input,
  );
  return readMomentsView(readSuccessData(response.data));
}

export async function deleteMoment(momentId: string): Promise<MomentsView> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.momentDelete.path, { momentId }),
  );
  return readMomentsView(readSuccessData(response.data));
}

export async function createCustomOccasion(input: {
  emoji: string;
  label: string;
}): Promise<MomentsView> {
  const response = await apiClient.post(
    apiContract.couples.occasionCreate.path,
    input,
  );
  return readMomentsView(readSuccessData(response.data));
}

export async function deleteCustomOccasion(
  occasionId: string,
): Promise<MomentsView> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.occasionDelete.path, { occasionId }),
  );
  return readMomentsView(readSuccessData(response.data));
}
