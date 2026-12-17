import { apiClient } from '../../../core/api/apiClient';
import { apiContract, fillPath } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import {
  readCapsulesView,
  type CapsuleMediaType,
  type CapsulesView,
} from '../model/capsule';

export interface CreateCapsuleInput {
  title: string;
  body?: string;
  mediaType: CapsuleMediaType;
  mediaKey?: string;
  unlockAt: string;
}

/** Every mutation answers with the caller's fresh viewer-relative view. */

export async function fetchCapsules(): Promise<CapsulesView> {
  const response = await apiClient.get(apiContract.couples.capsuleList.path);
  return readCapsulesView(readSuccessData(response.data));
}

export async function createCapsule(
  input: CreateCapsuleInput,
): Promise<CapsulesView> {
  const response = await apiClient.post(
    apiContract.couples.capsuleCreate.path,
    input,
  );
  return readCapsulesView(readSuccessData(response.data));
}

export async function openCapsule(capsuleId: string): Promise<CapsulesView> {
  const response = await apiClient.post(
    fillPath(apiContract.couples.capsuleOpen.path, { capsuleId }),
    {},
  );
  return readCapsulesView(readSuccessData(response.data));
}

export async function deleteCapsule(capsuleId: string): Promise<CapsulesView> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.capsuleDelete.path, { capsuleId }),
  );
  return readCapsulesView(readSuccessData(response.data));
}
