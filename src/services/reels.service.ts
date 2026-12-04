import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope, CursorPage } from '@/types/api';
import type { Post } from '@/types/post';

export interface ReelsQueryOptions {
  /** Changes on every explicit refresh so the ranked pool is reordered. */
  refresh?: string;
  /** Reels already seen in this session, so a refresh surfaces new material. */
  exclude?: string[];
}

export const reelsService = {
  async getReels(
    cursor?: string | null,
    limit = 8,
    options: ReelsQueryOptions = {},
  ): Promise<CursorPage<Post>> {
    const response = await apiClient.get<ApiEnvelope<CursorPage<Post>>>('/reels', {
      params: {
        cursor: cursor ?? undefined,
        limit,
        refresh: options.refresh || undefined,
        exclude: options.exclude?.length ? options.exclude.join(',') : undefined,
      },
    });
    return unwrap(response);
  },

  async getReel(postId: string): Promise<Post> {
    const response = await apiClient.get<ApiEnvelope<Post>>(`/reels/${postId}`);
    return unwrap(response);
  },
};
