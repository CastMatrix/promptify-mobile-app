import { apiClient } from '../../../core/api/apiClient';
import { apiContract } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import {
  readTriviaView,
  type TriviaMode,
  type TriviaView,
} from '../model/trivia';

/** Every call answers with the caller's fresh viewer-relative trivia view. */

export async function fetchTrivia(): Promise<TriviaView> {
  const response = await apiClient.get(apiContract.couples.triviaView.path);
  return readTriviaView(readSuccessData(response.data));
}

export async function startTriviaRound(input?: {
  mode?: TriviaMode;
  category?: string;
}): Promise<TriviaView> {
  const response = await apiClient.post(apiContract.couples.triviaStart.path, {
    mode: input?.mode ?? 'daily',
    ...(input?.category ? { category: input.category } : {}),
  });
  return readTriviaView(readSuccessData(response.data));
}

export async function answerTrivia(optionIndex: number): Promise<TriviaView> {
  const response = await apiClient.post(apiContract.couples.triviaAnswer.path, {
    optionIndex,
  });
  return readTriviaView(readSuccessData(response.data));
}

export async function nextTrivia(): Promise<TriviaView> {
  const response = await apiClient.post(apiContract.couples.triviaNext.path);
  return readTriviaView(readSuccessData(response.data));
}

export async function resetTrivia(): Promise<TriviaView> {
  const response = await apiClient.post(apiContract.couples.triviaReset.path);
  return readTriviaView(readSuccessData(response.data));
}

export async function createTriviaQuestion(input: {
  prompt: string;
  options: string[];
}): Promise<TriviaView> {
  const response = await apiClient.post(
    apiContract.couples.triviaQuestion.path,
    input,
  );
  return readTriviaView(readSuccessData(response.data));
}
