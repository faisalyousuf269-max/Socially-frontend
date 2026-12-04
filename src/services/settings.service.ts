import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope, CursorPage, MessageResponse } from '@/types/api';
import type {
  BlockedUser,
  ChangePasswordPayload,
  DeleteAccountPayload,
  NotificationPreferences,
  PrivacyPreferences,
  SessionInfo,
  ThemePreference,
  UserPreferences,
} from '@/types/settings';

export const settingsService = {
  async getPreferences(): Promise<UserPreferences> {
    const response = await apiClient.get<ApiEnvelope<UserPreferences>>('/users/me/preferences');
    return unwrap(response);
  },

  async updateTheme(theme: ThemePreference): Promise<UserPreferences> {
    const response = await apiClient.patch<ApiEnvelope<UserPreferences>>('/users/me/preferences', {
      theme,
    });
    return unwrap(response);
  },

  async getPrivacy(): Promise<PrivacyPreferences> {
    const response = await apiClient.get<ApiEnvelope<PrivacyPreferences>>('/users/me/privacy');
    return unwrap(response);
  },

  async updatePrivacy(payload: Partial<PrivacyPreferences>): Promise<PrivacyPreferences> {
    const response = await apiClient.patch<ApiEnvelope<PrivacyPreferences>>('/users/me/privacy', payload);
    return unwrap(response);
  },

  async getNotificationPreferences(): Promise<NotificationPreferences> {
    const response = await apiClient.get<ApiEnvelope<NotificationPreferences>>(
      '/users/me/notification-preferences',
    );
    return unwrap(response);
  },

  async updateNotificationPreferences(
    payload: Partial<NotificationPreferences>,
  ): Promise<NotificationPreferences> {
    const response = await apiClient.patch<ApiEnvelope<NotificationPreferences>>(
      '/users/me/notification-preferences',
      payload,
    );
    return unwrap(response);
  },

  async changePassword(payload: ChangePasswordPayload): Promise<MessageResponse> {
    const response = await apiClient.patch<ApiEnvelope<MessageResponse>>(
      '/users/me/password',
      payload,
    );
    return unwrap(response);
  },

  async getSessions(): Promise<SessionInfo[]> {
    const response = await apiClient.get<ApiEnvelope<SessionInfo[]>>('/users/me/sessions');
    return unwrap(response);
  },

  async revokeSession(sessionId: string): Promise<MessageResponse> {
    const response = await apiClient.delete<ApiEnvelope<MessageResponse>>(
      `/users/me/sessions/${encodeURIComponent(sessionId)}`,
    );
    return unwrap(response);
  },

  async revokeOtherSessions(): Promise<MessageResponse> {
    const response = await apiClient.delete<ApiEnvelope<MessageResponse>>('/users/me/sessions');
    return unwrap(response);
  },

  async getBlockedUsers(cursor?: string | null, limit = 20): Promise<CursorPage<BlockedUser>> {
    const response = await apiClient.get<ApiEnvelope<CursorPage<BlockedUser>>>('/users/me/blocked', {
      params: { cursor: cursor ?? undefined, limit },
    });
    return unwrap(response);
  },

  async unblockUser(username: string): Promise<MessageResponse> {
    const response = await apiClient.delete<ApiEnvelope<MessageResponse>>(
      `/users/me/blocked/${encodeURIComponent(username)}`,
    );
    return unwrap(response);
  },

  async deactivateAccount(password: string): Promise<MessageResponse> {
    const response = await apiClient.post<ApiEnvelope<MessageResponse>>('/users/me/deactivate', {
      password,
    });
    return unwrap(response);
  },

  async deleteAccount(payload: DeleteAccountPayload): Promise<MessageResponse> {
    const response = await apiClient.delete<ApiEnvelope<MessageResponse>>('/users/me', {
      data: payload,
    });
    return unwrap(response);
  },
};
