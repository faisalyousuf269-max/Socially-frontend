import type { UserSummary } from './user';
import type { CallLogSummary } from './call';

export type MessageKind = 'text' | 'post' | 'call' | 'voice';
export type MessageStatus = 'sent' | 'delivered' | 'read' | 'sending' | 'failed';

export interface VoiceMessageAsset {
  url: string;
  /** MP3 delivery URL that plays in every browser (including iOS Safari). */
  playbackUrl?: string | null;
  mimeType?: string | null;
  publicId: string | null;
  duration: number;
  format: string | null;
  bytes: number | null;
}

export interface SharedPostPreview {
  id: string;
  author: UserSummary;
  caption: string;
  media: Array<{
    url: string;
    type: 'image' | 'video';
    width: number | null;
    height: number | null;
  }>;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  isMine: boolean;
  kind: MessageKind;
  text: string;
  post: SharedPostPreview | null;
  audio: VoiceMessageAsset | null;
  call: CallLogSummary | null;
  status: MessageStatus;
  readAt: string | null;
  createdAt: string;
}

export interface LastMessage {
  text: string;
  kind: MessageKind;
  senderId: string;
  createdAt: string;
}

export interface ConversationMutePreferences {
  muteMessages: boolean;
  muteCalls: boolean;
  muted: boolean;
}

export interface ConversationSummary {
  id: string;
  user: UserSummary;
  lastMessage: LastMessage | null;
  unreadCount: number;
  preferences?: ConversationMutePreferences;
  updatedAt: string;
}

export interface MessagePage {
  items: ChatMessage[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface MessageAlertSender {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  isVerified?: boolean;
}

export interface MessageNewEvent {
  conversationId: string;
  message: ChatMessage;
  senderId: string;
  sender?: MessageAlertSender;
  mutedMessages?: boolean;
  preview?: string;
}

export interface MessageReadEvent {
  conversationId: string;
  readerId: string;
  readAt: string;
}

export interface SharePostPayload {
  postId: string;
  recipientIds: string[];
  text?: string;
}
