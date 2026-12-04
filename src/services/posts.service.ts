import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope, MessageResponse } from '@/types/api';
import type { CreatePostPayload, Post } from '@/types/post';

export const postsService = {
  async getPost(postId: string): Promise<Post> {
    const response = await apiClient.get<ApiEnvelope<Post>>(`/posts/${encodeURIComponent(postId)}`);
    return unwrap(response);
  },

  async createPost(payload: CreatePostPayload): Promise<Post> {
    const response = await apiClient.post<ApiEnvelope<Post>>('/posts', payload);
    return unwrap(response);
  },

  async deletePost(postId: string): Promise<MessageResponse> {
    const response = await apiClient.delete<ApiEnvelope<MessageResponse>>(
      `/posts/${encodeURIComponent(postId)}`,
    );
    return unwrap(response);
  },

  async reportPost(postId: string, reason: string): Promise<MessageResponse> {
    const response = await apiClient.post<ApiEnvelope<MessageResponse>>(
      `/posts/${encodeURIComponent(postId)}/report`,
      { reason },
    );
    return unwrap(response);
  },
};
