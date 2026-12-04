import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope, CursorPage } from '@/types/api';
import type { Post } from '@/types/post';
import type { UpdateProfilePayload, UserListPage, UserProfile } from '@/types/user';

export const usersService = {
  async getProfile(username: string): Promise<UserProfile> {
    const response = await apiClient.get<ApiEnvelope<UserProfile>>(
      `/users/${encodeURIComponent(username)}`,
    );
    return unwrap(response);
  },

  async getPosts(username: string, cursor?: string | null, limit = 24): Promise<CursorPage<Post>> {
    const response = await apiClient.get<ApiEnvelope<CursorPage<Post>>>(
      `/users/${encodeURIComponent(username)}/posts`,
      { params: { cursor: cursor ?? undefined, limit } },
    );
    return unwrap(response);
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
    const response = await apiClient.patch<ApiEnvelope<UserProfile>>('/users/me', payload);
    return unwrap(response);
  },

  async getFollowers(username: string, cursor?: string | null, limit = 20): Promise<UserListPage> {
    const response = await apiClient.get<ApiEnvelope<UserListPage>>(
      `/users/${encodeURIComponent(username)}/followers`,
      { params: { cursor: cursor ?? undefined, limit } },
    );
    return unwrap(response);
  },

  async getFollowing(username: string, cursor?: string | null, limit = 20): Promise<UserListPage> {
    const response = await apiClient.get<ApiEnvelope<UserListPage>>(
      `/users/${encodeURIComponent(username)}/following`,
      { params: { cursor: cursor ?? undefined, limit } },
    );
    return unwrap(response);
  },

  async blockUser(username: string): Promise<void> {
    await apiClient.post(`/users/${encodeURIComponent(username)}/block`);
  },

  async unblockUser(username: string): Promise<void> {
    await apiClient.delete(`/users/${encodeURIComponent(username)}/block`);
  },

  async reportUser(username: string, reason: string): Promise<void> {
    await apiClient.post(`/users/${encodeURIComponent(username)}/report`, { reason });
  },
};
