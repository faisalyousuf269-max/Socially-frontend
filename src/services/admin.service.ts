import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope, MessageResponse } from '@/types/api';
import type {
  AdminAnalytics,
  AdminListQuery,
  AdminPostPage,
  AdminReportPage,
  AdminSettings,
  AdminStats,
  AdminUserPage,
} from '@/types/admin';

export const adminService = {
  async getStats(): Promise<AdminStats> {
    const response = await apiClient.get<ApiEnvelope<AdminStats>>('/admin/stats');
    return unwrap(response);
  },

  async getUsers(query: AdminListQuery = {}): Promise<AdminUserPage> {
    const response = await apiClient.get<ApiEnvelope<AdminUserPage>>('/admin/users', { params: query });
    return unwrap(response);
  },

  async updateUserStatus(
    userId: string,
    status: 'active' | 'suspended',
  ): Promise<MessageResponse> {
    const response = await apiClient.patch<ApiEnvelope<MessageResponse>>(
      `/admin/users/${encodeURIComponent(userId)}/status`,
      { status },
    );
    return unwrap(response);
  },

  async updateUserRole(userId: string, role: 'user' | 'admin'): Promise<MessageResponse> {
    const response = await apiClient.patch<ApiEnvelope<MessageResponse>>(
      `/admin/users/${encodeURIComponent(userId)}/role`,
      { role },
    );
    return unwrap(response);
  },

  async getPosts(query: AdminListQuery = {}): Promise<AdminPostPage> {
    const response = await apiClient.get<ApiEnvelope<AdminPostPage>>('/admin/posts', { params: query });
    return unwrap(response);
  },

  async hidePost(postId: string): Promise<MessageResponse> {
    const response = await apiClient.patch<ApiEnvelope<MessageResponse>>(
      `/admin/posts/${encodeURIComponent(postId)}/hide`,
    );
    return unwrap(response);
  },

  async removePost(postId: string): Promise<MessageResponse> {
    const response = await apiClient.delete<ApiEnvelope<MessageResponse>>(
      `/admin/posts/${encodeURIComponent(postId)}`,
    );
    return unwrap(response);
  },

  async getReports(query: AdminListQuery = {}): Promise<AdminReportPage> {
    const response = await apiClient.get<ApiEnvelope<AdminReportPage>>('/admin/reports', {
      params: query,
    });
    return unwrap(response);
  },

  async resolveReport(reportId: string): Promise<MessageResponse> {
    const response = await apiClient.patch<ApiEnvelope<MessageResponse>>(
      `/admin/reports/${encodeURIComponent(reportId)}/resolve`,
    );
    return unwrap(response);
  },

  async dismissReport(reportId: string): Promise<MessageResponse> {
    const response = await apiClient.patch<ApiEnvelope<MessageResponse>>(
      `/admin/reports/${encodeURIComponent(reportId)}/dismiss`,
    );
    return unwrap(response);
  },

  async getAnalytics(range = '30d'): Promise<AdminAnalytics> {
    const response = await apiClient.get<ApiEnvelope<AdminAnalytics>>('/admin/analytics', {
      params: { range },
    });
    return unwrap(response);
  },

  async getSettings(): Promise<AdminSettings> {
    const response = await apiClient.get<ApiEnvelope<AdminSettings>>('/admin/settings');
    return unwrap(response);
  },

  async updateSettings(payload: Partial<AdminSettings>): Promise<AdminSettings> {
    const response = await apiClient.patch<ApiEnvelope<AdminSettings>>('/admin/settings', payload);
    return unwrap(response);
  },
};
