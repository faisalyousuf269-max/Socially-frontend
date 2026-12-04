import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope } from '@/types/api';
import type { Comment, CommentPage } from '@/types/post';

export const commentsService = {
  async getComments(postId: string, cursor?: string | null, limit = 20): Promise<CommentPage> {
    const response = await apiClient.get<ApiEnvelope<CommentPage>>(
      `/posts/${encodeURIComponent(postId)}/comments`,
      { params: { cursor: cursor ?? undefined, limit } },
    );
    return unwrap(response);
  },

  async addComment(postId: string, text: string, parentId?: string | null): Promise<Comment> {
    const response = await apiClient.post<ApiEnvelope<Comment>>(
      `/posts/${encodeURIComponent(postId)}/comments`,
      { text, parentId: parentId ?? undefined },
    );
    return unwrap(response);
  },

  async deleteComment(postId: string, commentId: string): Promise<void> {
    await apiClient.delete(
      `/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
    );
  },

  async likeComment(postId: string, commentId: string): Promise<Comment> {
    const response = await apiClient.post<ApiEnvelope<Comment>>(
      `/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/like`,
    );
    return unwrap(response);
  },

  async unlikeComment(postId: string, commentId: string): Promise<Comment> {
    const response = await apiClient.delete<ApiEnvelope<Comment>>(
      `/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/like`,
    );
    return unwrap(response);
  },
};
