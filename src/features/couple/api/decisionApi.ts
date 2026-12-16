import { apiClient } from '../../../core/api/apiClient';
import { apiContract, fillPath } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import {
  readDecideView,
  type DecideAskKind,
  type DecideView,
} from '../model/decision';

/** Every mutation answers with the caller's fresh viewer-relative view. */

export async function fetchDecisionView(): Promise<DecideView> {
  const response = await apiClient.get(apiContract.couples.decideView.path);
  return readDecideView(readSuccessData(response.data));
}

export async function addDecisionIdea(title: string): Promise<DecideView> {
  const response = await apiClient.post(
    apiContract.couples.decideAddIdea.path,
    { title },
  );
  return readDecideView(readSuccessData(response.data));
}

export async function deleteDecisionIdea(ideaId: string): Promise<DecideView> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.decideDeleteIdea.path, { ideaId }),
  );
  return readDecideView(readSuccessData(response.data));
}

export async function askDecision(kind: DecideAskKind): Promise<DecideView> {
  const response = await apiClient.post(apiContract.couples.decideAsk.path, {
    kind,
  });
  return readDecideView(readSuccessData(response.data));
}

export async function acceptDecision(): Promise<DecideView> {
  const response = await apiClient.post(
    apiContract.couples.decideAccept.path,
    {},
  );
  return readDecideView(readSuccessData(response.data));
}

export async function spinDecision(): Promise<DecideView> {
  const response = await apiClient.post(
    apiContract.couples.decideSpin.path,
    {},
  );
  return readDecideView(readSuccessData(response.data));
}

export async function resetDecision(): Promise<DecideView> {
  const response = await apiClient.post(
    apiContract.couples.decideReset.path,
    {},
  );
  return readDecideView(readSuccessData(response.data));
}
