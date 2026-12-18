import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';

import { realtimeClient } from '../../../core/realtime/socketClient';
import { AppError } from '../../../core/errors/AppError';
import { isRecord } from '../../../core/api/envelope';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import {
  deleteChatMessageRest,
  editChatMessageRest,
  fetchChatHistory,
  fetchChatSummary,
  markChatReadRest,
  sendChatMessageRest,
  type ChatSendInput,
} from '../api/chatApi';
import {
  applyDeleted,
  compareMessages,
  latestPartnerMessageId,
  makeClientId,
  upsertMessage,
} from '../model/chat';
import {
  readChatMessage,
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

export const chatKeys = {
  all: ['chat'] as const,
  summary: ['chat', 'summary'] as const,
  messages: ['chat', 'messages'] as const,
};

export const CHAT_RECEIVED_EVENT = 'chat:received';
export const CHAT_EDITED_EVENT = 'chat:edited';
export const CHAT_DELETED_EVENT = 'chat:deleted';
export const CHAT_READ_EVENT = 'chat:read';
export const CHAT_TYPING_EVENT = 'chat:typing';

type ChatInfinite = InfiniteData<ChatHistoryPage, string | null>;

function flattenPages(data: ChatInfinite | undefined): ChatMessage[] {
  let acc: ChatMessage[] = [];
  for (const page of data?.pages ?? []) {
    for (const message of page.messages) {
      acc = upsertMessage(acc, message);
    }
  }
  return acc;
}

function mapPages(
  client: QueryClient,
  transform: (page: ChatHistoryPage) => ChatHistoryPage,
): void {
  client.setQueryData<ChatInfinite>(chatKeys.messages, old => {
    if (!old) {
      return old;
    }
    return { ...old, pages: old.pages.map(transform) };
  });
}

function insertMessage(client: QueryClient, message: ChatMessage): void {
  client.setQueryData<ChatInfinite>(chatKeys.messages, old => {
    const page: ChatHistoryPage = {
      messages: upsertMessage(old?.pages[0]?.messages ?? [], message),
      nextCursor: old?.pages[0]?.nextCursor ?? null,
      unreadCount: old?.pages[0]?.unreadCount ?? 0,
    };
    if (!old || old.pages.length === 0) {
      return {
        pages: [page],
        pageParams: [null],
      };
    }
    return {
      ...old,
      pages: old.pages.map((existing, index) =>
        index === 0
          ? { ...existing, messages: upsertMessage(existing.messages, message) }
          : existing,
      ),
    };
  });
}

function replaceMessageEverywhere(
  client: QueryClient,
  message: ChatMessage,
): void {
  mapPages(client, page => ({
    ...page,
    messages: upsertMessage(page.messages, message),
  }));
}

function parseSendResult(raw: unknown): SendChatResult {
  const parsed = readSendChatResult(raw);
  if (!parsed) {
    throw new AppError(
      'chat_parse',
      'Your message could not be sent. Try again.',
    );
  }
  return parsed;
}

function parseMarkReadResult(raw: unknown): MarkReadResult {
  const parsed = readMarkReadResult(raw);
  if (!parsed) {
    throw new AppError('chat_parse', 'Could not update read receipts.');
  }
  return parsed;
}

/** Fire-and-forget typing signal; the screen throttles how often it calls this. */
export function emitChatTyping(isTyping: boolean): void {
  realtimeClient.request('chat:typing', { isTyping }).catch(() => undefined);
}

export function useChatSummary() {
  const { home } = usePartnerHome();
  const linked = home.data?.status === 'linked';
  return useQuery({
    queryKey: chatKeys.summary,
    queryFn: fetchChatSummary,
    enabled: linked,
    staleTime: 10_000,
  });
}

/**
 * Keeps the floating-button badge honest while the chat screen is closed:
 * every chat event refreshes the summary (partner, last message, unread).
 */
export function useChatSummarySync(): void {
  const client = useQueryClient();
  const { home } = usePartnerHome();
  const linked = home.data?.status === 'linked';

  useEffect(() => {
    if (!linked) {
      return undefined;
    }
    const refresh = () => {
      client
        .invalidateQueries({ queryKey: chatKeys.summary })
        .catch(() => undefined);
    };
    const offReceived = realtimeClient.on(CHAT_RECEIVED_EVENT, refresh);
    const offRead = realtimeClient.on(CHAT_READ_EVENT, refresh);
    const offEdited = realtimeClient.on(CHAT_EDITED_EVENT, refresh);
    const offDeleted = realtimeClient.on(CHAT_DELETED_EVENT, refresh);
    const offConnect = realtimeClient.onConnect(refresh);
    return () => {
      offReceived();
      offRead();
      offEdited();
      offDeleted();
      offConnect();
    };
  }, [client, linked]);
}

export function useChatMessages() {
  const client = useQueryClient();
  const { home } = usePartnerHome();
  const linked = home.data?.status === 'linked';
  const youId = home.data?.youId ?? null;
  const [partnerTyping, setPartnerTyping] = useState(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMarkedRef = useRef<string | null>(null);

  const query = useInfiniteQuery<
    ChatHistoryPage,
    Error,
    ChatInfinite,
    typeof chatKeys.messages,
    string | null
  >({
    queryKey: chatKeys.messages,
    queryFn: ({ pageParam }) =>
      fetchChatHistory({ before: pageParam ?? undefined, limit: 50 }),
    initialPageParam: null as string | null,
    getNextPageParam: lastPage => lastPage.nextCursor,
    enabled: linked,
    staleTime: 10_000,
  });

  const messages = useMemo(() => flattenPages(query.data), [query.data]);

  useEffect(() => {
    if (!linked) {
      return undefined;
    }
    const refreshAll = () => {
      client
        .invalidateQueries({ queryKey: chatKeys.messages })
        .catch(() => undefined);
      client
        .invalidateQueries({ queryKey: chatKeys.summary })
        .catch(() => undefined);
    };
    const offReceived = realtimeClient.on(CHAT_RECEIVED_EVENT, payload => {
      const message = readChatMessage(payload);
      if (message) {
        insertMessage(client, message);
      }
    });
    const offEdited = realtimeClient.on(CHAT_EDITED_EVENT, payload => {
      const message = readChatMessage(payload);
      if (message) {
        replaceMessageEverywhere(client, message);
      }
    });
    const offDeleted = realtimeClient.on(CHAT_DELETED_EVENT, payload => {
      const messageId = isRecord(payload) ? payload.messageId : null;
      if (typeof messageId === 'string') {
        mapPages(client, page => ({
          ...page,
          messages: applyDeleted(page.messages, messageId),
        }));
      }
    });
    const offRead = realtimeClient.on(CHAT_READ_EVENT, payload => {
      if (!isRecord(payload)) {
        return;
      }
      const readerId = payload.readerId;
      if (readerId === youId) {
        client.setQueryData<ChatSummary>(chatKeys.summary, old =>
          old ? { ...old, unreadCount: 0 } : old,
        );
        return;
      }
      // The partner read my messages: flip their ticks.
      mapPages(client, page => ({
        ...page,
        messages: page.messages.map(message =>
          message.senderId === youId && !message.deleted
            ? { ...message, read: true }
            : message,
        ),
      }));
    });
    const offTyping = realtimeClient.on(CHAT_TYPING_EVENT, payload => {
      const isTyping = isRecord(payload) && payload.isTyping === true;
      setPartnerTyping(isTyping);
      if (typingTimer.current) {
        clearTimeout(typingTimer.current);
      }
      if (isTyping) {
        typingTimer.current = setTimeout(() => setPartnerTyping(false), 4000);
      }
    });
    const offConnect = realtimeClient.onConnect(refreshAll);
    return () => {
      offReceived();
      offEdited();
      offDeleted();
      offRead();
      offTyping();
      offConnect();
      if (typingTimer.current) {
        clearTimeout(typingTimer.current);
      }
    };
  }, [client, linked, youId]);

  const deliver = useCallback(
    async (input: ChatSendInput): Promise<SendChatResult> => {
      if (realtimeClient.isConnected()) {
        try {
          const raw = await realtimeClient.request<unknown>('chat:send', {
            ...(input.body !== undefined ? { body: input.body } : {}),
            clientId: input.clientId,
            ...(input.mediaType ? { mediaType: input.mediaType } : {}),
            ...(input.mediaKey ? { mediaKey: input.mediaKey } : {}),
            ...(input.voiceDurationMs !== undefined
              ? { voiceDurationMs: input.voiceDurationMs }
              : {}),
          });
          return parseSendResult(raw);
        } catch (error) {
          // A definite server rejection (e.g. not linked) should not be
          // retried over REST into a second confusing error.
          if (error instanceof AppError && error.code !== 'realtime_offline') {
            throw error;
          }
        }
      }
      return sendChatMessageRest(input);
    },
    [],
  );

  const send = useCallback(
    async (text: string): Promise<void> => {
      if (!youId) {
        throw new AppError('chat_not_linked', 'Link with your partner first.');
      }
      const body = text.trim();
      if (!body) {
        return;
      }
      const clientId = makeClientId();
      const temp: ChatMessage = {
        id: `temp-${clientId}`,
        conversationId: '',
        senderId: youId,
        clientId,
        body,
        mediaUrl: null,
        mediaType: null,
        voiceDurationMs: null,
        delivered: false,
        read: false,
        edited: false,
        deleted: false,
        createdAt: new Date().toISOString(),
        pending: true,
      };
      insertMessage(client, temp);
      try {
        const result = await deliver({ body, clientId });
        mapPages(client, page => ({
          ...page,
          messages: page.messages.filter(m => m.id !== temp.id),
        }));
        replaceMessageEverywhere(client, result.message);
        client
          .invalidateQueries({ queryKey: chatKeys.summary })
          .catch(() => undefined);
      } catch (error) {
        mapPages(client, page => ({
          ...page,
          messages: page.messages.map(m =>
            m.id === temp.id ? { ...m, pending: false, failed: true } : m,
          ),
        }));
        throw error;
      }
    },
    [client, deliver, youId],
  );

  /**
   * Sends an already-uploaded photo/voice attachment. Shows instantly from
   * the local file while the server message (with its signed url) is in
   * flight; the upload key rides on the temp so a retry can resend it.
   */
  const sendMedia = useCallback(
    async (input: {
      mediaType: 'photo' | 'voice';
      mediaKey: string;
      voiceDurationMs?: number;
      localUri: string;
      caption?: string;
    }): Promise<void> => {
      if (!youId) {
        throw new AppError('chat_not_linked', 'Link with your partner first.');
      }
      const clientId = makeClientId();
      const caption = input.caption?.trim() ?? '';
      const temp: ChatMessage = {
        id: `temp-${clientId}`,
        conversationId: '',
        senderId: youId,
        clientId,
        body: caption,
        mediaUrl: input.localUri,
        mediaType: input.mediaType,
        voiceDurationMs: input.voiceDurationMs ?? null,
        mediaKey: input.mediaKey,
        delivered: false,
        read: false,
        edited: false,
        deleted: false,
        createdAt: new Date().toISOString(),
        pending: true,
      };
      insertMessage(client, temp);
      try {
        const result = await deliver({
          ...(caption ? { body: caption } : {}),
          clientId,
          mediaType: input.mediaType,
          mediaKey: input.mediaKey,
          ...(input.voiceDurationMs !== undefined
            ? { voiceDurationMs: input.voiceDurationMs }
            : {}),
        });
        mapPages(client, page => ({
          ...page,
          messages: page.messages.filter(m => m.id !== temp.id),
        }));
        replaceMessageEverywhere(client, result.message);
        client
          .invalidateQueries({ queryKey: chatKeys.summary })
          .catch(() => undefined);
      } catch (error) {
        mapPages(client, page => ({
          ...page,
          messages: page.messages.map(m =>
            m.id === temp.id ? { ...m, pending: false, failed: true } : m,
          ),
        }));
        throw error;
      }
    },
    [client, deliver, youId],
  );

  const resend = useCallback(
    async (message: ChatMessage): Promise<void> => {
      if (!message.clientId || !message.failed) {
        return;
      }
      mapPages(client, page => ({
        ...page,
        messages: page.messages.map(m =>
          m.id === message.id ? { ...m, failed: false, pending: true } : m,
        ),
      }));
      try {
        const result = await deliver(
          message.mediaType && message.mediaKey
            ? {
                ...(message.body ? { body: message.body } : {}),
                clientId: message.clientId,
                mediaType: message.mediaType,
                mediaKey: message.mediaKey,
                ...(message.voiceDurationMs !== null &&
                message.voiceDurationMs !== undefined
                  ? { voiceDurationMs: message.voiceDurationMs }
                  : {}),
              }
            : { body: message.body, clientId: message.clientId },
        );
        mapPages(client, page => ({
          ...page,
          messages: page.messages.filter(m => m.id !== message.id),
        }));
        replaceMessageEverywhere(client, result.message);
      } catch {
        mapPages(client, page => ({
          ...page,
          messages: page.messages.map(m =>
            m.id === message.id ? { ...m, pending: false, failed: true } : m,
          ),
        }));
      }
    },
    [client, deliver],
  );

  const edit = useCallback(
    async (messageId: string, text: string): Promise<void> => {
      const body = text.trim();
      if (!body) {
        return;
      }
      let updated: ChatMessage;
      if (realtimeClient.isConnected()) {
        try {
          const raw = await realtimeClient.request<unknown>('chat:edit', {
            messageId,
            body,
          });
          const parsed = readChatMessage(raw);
          if (!parsed) {
            throw new AppError('chat_parse', 'Your edit could not be saved.');
          }
          updated = parsed;
        } catch (error) {
          if (error instanceof AppError && error.code !== 'realtime_offline') {
            throw error;
          }
          updated = await editChatMessageRest(messageId, body);
        }
      } else {
        updated = await editChatMessageRest(messageId, body);
      }
      replaceMessageEverywhere(client, updated);
    },
    [client],
  );

  const remove = useCallback(
    async (messageId: string): Promise<void> => {
      let deleted: ChatMessage | null = null;
      if (realtimeClient.isConnected()) {
        try {
          const raw = await realtimeClient.request<unknown>('chat:delete', {
            messageId,
          });
          deleted = readChatMessage(raw);
        } catch (error) {
          if (error instanceof AppError && error.code !== 'realtime_offline') {
            throw error;
          }
        }
      }
      if (!deleted) {
        deleted = await deleteChatMessageRest(messageId);
      }
      replaceMessageEverywhere(client, deleted);
    },
    [client],
  );

  const markAllRead = useCallback(async (): Promise<void> => {
    if (!youId) {
      return;
    }
    const current = flattenPages(
      client.getQueryData<ChatInfinite, typeof chatKeys.messages>(
        chatKeys.messages,
      ),
    );
    const target = latestPartnerMessageId(current, youId);
    if (!target || target === lastMarkedRef.current) {
      return;
    }
    lastMarkedRef.current = target;
    try {
      if (realtimeClient.isConnected()) {
        const raw = await realtimeClient.request<unknown>('chat:mark-read', {
          upToMessageId: target,
        });
        parseMarkReadResult(raw);
      } else {
        await markChatReadRest(target);
      }
      client.setQueryData<ChatSummary>(chatKeys.summary, old =>
        old ? { ...old, unreadCount: 0 } : old,
      );
      // Everything from the partner up to the target is read on this device too.
      const targetMessage = current.find(m => m.id === target);
      mapPages(client, page => ({
        ...page,
        messages: page.messages.map(message =>
          message.senderId !== youId &&
          !message.deleted &&
          (!targetMessage || compareMessages(message, targetMessage) <= 0)
            ? { ...message, read: true }
            : message,
        ),
      }));
    } catch {
      lastMarkedRef.current = null;
    }
  }, [client, youId]);

  const fetchOlder = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) {
      void query.fetchNextPage().catch(() => undefined);
    }
  }, [query]);

  return {
    messages,
    youId,
    partnerTyping,
    isLoading: query.isLoading,
    isFetchingOlder: query.isFetchingNextPage,
    hasOlder: query.hasNextPage ?? false,
    fetchOlder,
    send,
    sendMedia,
    resend,
    edit,
    remove,
    markAllRead,
  };
}
