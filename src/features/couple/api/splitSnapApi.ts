import { apiClient } from '../../../core/api/apiClient';
import { apiContract } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import {
  readSplitSnapMemory,
  readSplitSnapTimeline,
  readSplitSnapView,
  type SplitSnapCamera,
  type SplitSnapMemoryView,
  type SplitSnapTimelineView,
  type SplitSnapView,
} from '../model/splitSnap';

/** Every call answers with the caller's fresh viewer-relative split-snap view. */

export async function fetchSplitSnap(): Promise<SplitSnapView> {
  const response = await apiClient.get(apiContract.couples.splitSnapView.path);
  return readSplitSnapView(readSuccessData(response.data));
}

export async function startSplitSnap(): Promise<SplitSnapView> {
  const response = await apiClient.post(
    apiContract.couples.splitSnapStart.path,
  );
  return readSplitSnapView(readSuccessData(response.data));
}

export async function submitSplitSnap(input: {
  mediaKey: string;
  camera: SplitSnapCamera;
}): Promise<SplitSnapView> {
  const response = await apiClient.post(
    apiContract.couples.splitSnapSubmit.path,
    {
      mediaKey: input.mediaKey,
      camera: input.camera,
    },
  );
  return readSplitSnapView(readSuccessData(response.data));
}

export async function resetSplitSnap(): Promise<SplitSnapView> {
  const response = await apiClient.post(
    apiContract.couples.splitSnapReset.path,
  );
  return readSplitSnapView(readSuccessData(response.data));
}

export async function fetchSplitSnapTimeline(): Promise<SplitSnapTimelineView> {
  const response = await apiClient.get(
    apiContract.couples.splitSnapTimeline.path,
  );
  return readSplitSnapTimeline(readSuccessData(response.data));
}

export async function fetchSplitSnapVault(): Promise<SplitSnapTimelineView> {
  const response = await apiClient.get(apiContract.couples.splitSnapVault.path);
  return readSplitSnapTimeline(readSuccessData(response.data));
}

export async function setSplitSnapVault(
  memoryId: string,
  saved: boolean,
): Promise<SplitSnapMemoryView> {
  const response = await apiClient.post(
    apiContract.couples.splitSnapVaultSave.path.replace(':memoryId', memoryId),
    { saved },
  );
  return readSplitSnapMemory(readSuccessData(response.data));
}
