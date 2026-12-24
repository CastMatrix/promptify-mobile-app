import { apiClient } from '../../../core/api/apiClient';
import { apiContract } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import { readTelepathyView, type TelepathyView } from '../model/telepathy';

/** Every call answers with the caller's fresh viewer-relative telepathy view. */

export async function fetchTelepathy(): Promise<TelepathyView> {
  const response = await apiClient.get(apiContract.couples.telepathyView.path);
  return readTelepathyView(readSuccessData(response.data));
}

export async function startTelepathy(): Promise<TelepathyView> {
  const response = await apiClient.post(
    apiContract.couples.telepathyStart.path,
  );
  return readTelepathyView(readSuccessData(response.data));
}

export async function submitTelepathy(entry: string): Promise<TelepathyView> {
  const response = await apiClient.post(
    apiContract.couples.telepathySubmit.path,
    {
      entry,
    },
  );
  return readTelepathyView(readSuccessData(response.data));
}

export async function nextTelepathy(): Promise<TelepathyView> {
  const response = await apiClient.post(apiContract.couples.telepathyNext.path);
  return readTelepathyView(readSuccessData(response.data));
}

export async function resetTelepathy(): Promise<TelepathyView> {
  const response = await apiClient.post(
    apiContract.couples.telepathyReset.path,
  );
  return readTelepathyView(readSuccessData(response.data));
}
