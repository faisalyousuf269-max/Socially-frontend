import { apiClient } from './api';
import { unwrap } from './response';
import { appConfig } from '@/config/env';
import type { ApiEnvelope, MessageResponse } from '@/types/api';
import type { NotificationPage } from '@/types/notification';

export const notificationsService = {
  async getNotifications(cursor?: string | null, limit = appConfig.notificationsPageSize): Promise<NotificationPage> {
    const response = await apiClient.get<ApiEnvelope<NotificationPage>>('/notifications', {
      params: { cursor: cursor ?? undefined, limit },
    });
    return unwrap(response);
  },

  async getUnreadCount(): Promise<number> {
    const response = await apiClient.get<ApiEnvelope<{ count: number }>>('/notifications/unread-count');
    return unwrap(response).count;
  },

  async markAsRead(notificationId: string): Promise<MessageResponse> {
    const response = await apiClient.patch<ApiEnvelope<MessageResponse>>(
      `/notifications/${encodeURIComponent(notificationId)}/read`,
    );
    return unwrap(response);
  },

  async markAllAsRead(): Promise<MessageResponse> {
    const response = await apiClient.patch<ApiEnvelope<MessageResponse>>('/notifications/read-all');
    return unwrap(response);
  },
};
