import { apiClient } from '../../../core/api/apiClient';
import { apiContract, fillPath } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import { AppError } from '../../../core/errors/AppError';
import {
  readChatHistoryPage,
  readChatMessage,
  readChatSummary,
  readMarkReadResult,
  readSendChatResult,
} from '../model/chatParse';
import type {
  ChatHistoryPage,
  ChatMessage,
  ChatSummary,
  MarkReadResult,
  SendChatResult,
} from '../model/types';

function chatError(): AppError {
  return new AppError(
    'chat_parse',
    'Your messages could not be read. Try again.',
  );
}

export async function fetchChatSummary(): Promise<ChatSummary> {
  const response = await apiClient.get(apiContract.couples.chatSummary.path);
  const summary = readChatSummary(readSuccessData(response.data));
  if (!summary) {
    throw chatError();
  }
  return summary;
}

export async function fetchChatHistory(input: {
  before?: string;
  limit?: number;
}): Promise<ChatHistoryPage> {
  const response = await apiClient.get(apiContract.couples.chatMessages.path, {
    params: {
      ...(input.before ? { before: input.before } : {}),
      limit: input.limit ?? 50,
    },
  });
  const page = readChatHistoryPage(readSuccessData(response.data));
  if (!page) {
    throw chatError();
  }
  return page;
}

export interface ChatSendInput {
  body?: string;
  clientId: string;
  mediaType?: 'photo' | 'voice';
  mediaKey?: string;
  voiceDurationMs?: number;
}

export async function sendChatMessageRest(
  input: ChatSendInput,
): Promise<SendChatResult> {
  const response = await apiClient.post(apiContract.couples.chatSend.path, {
    ...(input.body !== undefined ? { body: input.body } : {}),
    clientId: input.clientId,
    ...(input.mediaType ? { mediaType: input.mediaType } : {}),
    ...(input.mediaKey ? { mediaKey: input.mediaKey } : {}),
    ...(input.voiceDurationMs !== undefined
      ? { voiceDurationMs: input.voiceDurationMs }
      : {}),
  });
  const result = readSendChatResult(readSuccessData(response.data));
  if (!result) {
    throw chatError();
  }
  return result;
}

export async function markChatReadRest(
  upToMessageId?: string | null,
): Promise<MarkReadResult> {
  const response = await apiClient.post(apiContract.couples.chatRead.path, {
    ...(upToMessageId ? { upToMessageId } : {}),
  });
  const result = readMarkReadResult(readSuccessData(response.data));
  if (!result) {
    throw chatError();
  }
  return result;
}

export async function editChatMessageRest(
  messageId: string,
  body: string,
): Promise<ChatMessage> {
  const response = await apiClient.patch(
    fillPath(apiContract.couples.chatMessage.path, { messageId }),
    { body },
  );
  const message = readChatMessage(readSuccessData(response.data));
  if (!message) {
    throw chatError();
  }
  return message;
}

export async function deleteChatMessageRest(
  messageId: string,
): Promise<ChatMessage> {
  const response = await apiClient.delete(
    fillPath(apiContract.couples.chatRemove.path, { messageId }),
  );
  const message = readChatMessage(readSuccessData(response.data));
  if (!message) {
    throw chatError();
  }
  return message;
}
