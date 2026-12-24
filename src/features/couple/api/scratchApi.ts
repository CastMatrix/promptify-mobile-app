import { apiClient } from '../../../core/api/apiClient';
import { apiContract } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import {
  readScratchView,
  type FoilTheme,
  type ScratchView,
} from '../model/scratch';

/** Every call answers with the caller's fresh viewer-relative scratch view. */

export async function fetchScratch(): Promise<ScratchView> {
  const response = await apiClient.get(apiContract.couples.scratchView.path);
  return readScratchView(readSuccessData(response.data));
}

export async function dealScratch(): Promise<ScratchView> {
  const response = await apiClient.post(apiContract.couples.scratchDeal.path);
  return readScratchView(readSuccessData(response.data));
}

export async function reportScratchProgress(
  percent: number,
): Promise<ScratchView> {
  const response = await apiClient.post(
    apiContract.couples.scratchProgress.path,
    {
      percent,
    },
  );
  return readScratchView(readSuccessData(response.data));
}

export async function revealScratch(percent: number): Promise<ScratchView> {
  const response = await apiClient.post(
    apiContract.couples.scratchReveal.path,
    {
      percent,
    },
  );
  return readScratchView(readSuccessData(response.data));
}

export async function setScratchFoil(
  foilTheme: FoilTheme,
): Promise<ScratchView> {
  const response = await apiClient.post(apiContract.couples.scratchFoil.path, {
    foilTheme,
  });
  return readScratchView(readSuccessData(response.data));
}

export async function resetScratchCard(): Promise<ScratchView> {
  const response = await apiClient.post(apiContract.couples.scratchReset.path);
  return readScratchView(readSuccessData(response.data));
}
