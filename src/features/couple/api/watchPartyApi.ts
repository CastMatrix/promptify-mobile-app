import { apiClient } from '../../../core/api/apiClient';
import { apiContract } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import {
  readWatchPartyView,
  type WatchPartyView,
  type WatchPlatformName,
} from '../model/watchParty';

/** Every call answers with the caller's fresh viewer-relative party view. */

export async function fetchWatchParty(): Promise<WatchPartyView> {
  const response = await apiClient.get(apiContract.couples.watchPartyView.path);
  return readWatchPartyView(readSuccessData(response.data));
}

export async function setWatchShow(input: {
  platform: WatchPlatformName;
  title: string;
}): Promise<WatchPartyView> {
  const response = await apiClient.put(
    apiContract.couples.watchShowSet.path,
    input,
  );
  return readWatchPartyView(readSuccessData(response.data));
}

export async function setWatchReady(ready: boolean): Promise<WatchPartyView> {
  const response = await apiClient.post(
    apiContract.couples.watchReadySet.path,
    { ready },
  );
  return readWatchPartyView(readSuccessData(response.data));
}

export async function startWatchCountdown(): Promise<WatchPartyView> {
  const response = await apiClient.post(apiContract.couples.watchStart.path);
  return readWatchPartyView(readSuccessData(response.data));
}

export async function resetWatchParty(): Promise<WatchPartyView> {
  const response = await apiClient.post(apiContract.couples.watchReset.path);
  return readWatchPartyView(readSuccessData(response.data));
}
