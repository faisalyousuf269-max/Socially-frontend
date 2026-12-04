import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope } from '@/types/api';
import type { FollowStatus } from '@/types/user';

export interface FollowState {
  followStatus: FollowStatus;
  followersCount: number;
}

export const followsService = {
  async followUser(username: string): Promise<FollowState> {
    const response = await apiClient.post<ApiEnvelope<FollowState>>(
      `/users/${encodeURIComponent(username)}/follow`,
    );
    return unwrap(response);
  },

  async unfollowUser(username: string): Promise<FollowState> {
    const response = await apiClient.delete<ApiEnvelope<FollowState>>(
      `/users/${encodeURIComponent(username)}/follow`,
    );
    return unwrap(response);
  },

  async acceptRequest(username: string): Promise<FollowState> {
    const response = await apiClient.post<ApiEnvelope<FollowState>>(
      `/users/${encodeURIComponent(username)}/follow/accept`,
    );
    return unwrap(response);
  },

  async declineRequest(username: string): Promise<FollowState> {
    const response = await apiClient.delete<ApiEnvelope<FollowState>>(
      `/users/${encodeURIComponent(username)}/follow/request`,
    );
    return unwrap(response);
  },
};
