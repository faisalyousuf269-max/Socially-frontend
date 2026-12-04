import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope, CursorPage } from '@/types/api';
import type { Post } from '@/types/post';
import type { SavedCollection } from '@/types/discovery';

export interface SaveState {
  isSaved: boolean;
  savesCount: number;
}

export const savedService = {
  async getSavedPosts(
    cursor?: string | null,
    limit = 24,
    collectionId?: string | null,
  ): Promise<CursorPage<Post>> {
    const response = await apiClient.get<ApiEnvelope<CursorPage<Post>>>('/saved', {
      params: { cursor: cursor ?? undefined, limit, collectionId: collectionId ?? undefined },
    });
    return unwrap(response);
  },

  async getCollections(): Promise<SavedCollection[]> {
    const response = await apiClient.get<ApiEnvelope<SavedCollection[]>>('/saved/collections');
    return unwrap(response);
  },

  async savePost(postId: string): Promise<SaveState> {
    const response = await apiClient.post<ApiEnvelope<SaveState>>(
      `/posts/${encodeURIComponent(postId)}/save`,
    );
    return unwrap(response);
  },

  async unsavePost(postId: string): Promise<SaveState> {
    const response = await apiClient.delete<ApiEnvelope<SaveState>>(
      `/posts/${encodeURIComponent(postId)}/save`,
    );
    return unwrap(response);
  },
};
