export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  clientId: string | null;
  body: string;
  /** Signed download url for photo/voice attachments; null for plain text. */
  mediaUrl: string | null;
  mediaType: 'photo' | 'voice' | null;
  voiceDurationMs: number | null;
  /** Local-only: upload key kept on optimistic temps so a retry can resend. */
  mediaKey?: string | null;
  delivered: boolean;
  read: boolean;
  edited: boolean;
  deleted: boolean;
  createdAt: string;
  /** Local-only optimistic state while a send is in flight. */
  pending?: boolean;
  /** Local-only: the last send attempt failed and can be retried. */
  failed?: boolean;
}

export interface ChatSummary {
  conversationId: string | null;
  lastMessage: ChatMessage | null;
  unreadCount: number;
  partnerId: string;
  partnerName: string | null;
  partnerOnline: boolean;
}

export interface ChatHistoryPage {
  messages: ChatMessage[];
  nextCursor: string | null;
  unreadCount: number;
}

export interface SendChatResult {
  message: ChatMessage;
  delivered: boolean;
  duplicate: boolean;
}

export interface MarkReadResult {
  unreadCount: number;
  marked: number;
}
