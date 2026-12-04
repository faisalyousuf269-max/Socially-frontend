import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope } from '@/types/api';

export interface LikeState {
  isLiked: boolean;
  likesCount: number;
}

export const likesService = {
  async likePost(postId: string): Promise<LikeState> {
    const response = await apiClient.post<ApiEnvelope<LikeState>>(
      `/posts/${encodeURIComponent(postId)}/like`,
    );
    return unwrap(response);
  },

  async unlikePost(postId: string): Promise<LikeState> {
    const response = await apiClient.delete<ApiEnvelope<LikeState>>(
      `/posts/${encodeURIComponent(postId)}/like`,
    );
    return unwrap(response);
  },
};
