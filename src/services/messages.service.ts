import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope } from '@/types/api';
import type {
  ChatMessage,
  ConversationMutePreferences,
  ConversationSummary,
  MessagePage,
  SharePostPayload,
} from '@/types/message';
import type { UserSummary } from '@/types/user';

export const messagesService = {
  async getConversations(search?: string): Promise<{ conversations: ConversationSummary[] }> {
    const response = await apiClient.get<ApiEnvelope<{ conversations: ConversationSummary[] }>>(
      '/messages/conversations',
      { params: { search: search?.trim() || undefined } },
    );
    return unwrap(response);
  },

  async createConversation(userId: string): Promise<{ conversation: ConversationSummary }> {
    const response = await apiClient.post<ApiEnvelope<{ conversation: ConversationSummary }>>(
      '/messages/conversations',
      { userId },
    );
    return unwrap(response);
  },

  async getRecipients(query = ''): Promise<{ users: UserSummary[] }> {
    const response = await apiClient.get<ApiEnvelope<{ users: UserSummary[] }>>(
      '/messages/recipients',
      { params: { q: query.trim() || undefined } },
    );
    return unwrap(response);
  },

  async getMessages(conversationId: string, cursor?: string | null): Promise<MessagePage> {
    const response = await apiClient.get<ApiEnvelope<MessagePage>>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
      { params: { cursor: cursor ?? undefined } },
    );
    return unwrap(response);
  },

  async sendMessage(
    conversationId: string,
    payload: { text?: string; postId?: string; audioPublicId?: string },
  ): Promise<{ message: ChatMessage }> {
    const response = await apiClient.post<ApiEnvelope<{ message: ChatMessage }>>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
      payload,
    );
    return unwrap(response);
  },

  async markRead(conversationId: string): Promise<{ updated: number; unreadCount: number }> {
    const response = await apiClient.post<ApiEnvelope<{ updated: number; unreadCount: number }>>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/read`,
    );
    return unwrap(response);
  },

  async markUnread(conversationId: string): Promise<{ unreadCount: number }> {
    const response = await apiClient.post<ApiEnvelope<{ unreadCount: number }>>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/unread`,
    );
    return unwrap(response);
  },

  async updateConversationPreferences(
    conversationId: string,
    payload: { muteMessages?: boolean; muteCalls?: boolean },
  ): Promise<ConversationMutePreferences> {
    const response = await apiClient.patch<ApiEnvelope<{ preferences: ConversationMutePreferences }>>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/preferences`,
      payload,
    );
    return unwrap(response).preferences;
  },

  async getUnreadCount(): Promise<number> {
    const response = await apiClient.get<ApiEnvelope<{ count: number }>>('/messages/unread-count');
    return unwrap(response).count;
  },

  async sharePost(payload: SharePostPayload): Promise<{ sent: number }> {
    const response = await apiClient.post<ApiEnvelope<{ sent: number }>>('/messages/share', payload);
    return unwrap(response);
  },
};
