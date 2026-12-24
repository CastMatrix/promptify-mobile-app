import { apiClient } from '../../../core/api/apiClient';
import { apiContract } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import { readSplitSnapView, type SplitSnapView } from '../model/splitSnap';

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
  frontKey: string;
  backKey: string;
}): Promise<SplitSnapView> {
  const response = await apiClient.post(
    apiContract.couples.splitSnapSubmit.path,
    {
      frontKey: input.frontKey,
      backKey: input.backKey,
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
