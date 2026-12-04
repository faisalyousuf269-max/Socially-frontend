import { apiClient } from './api';
import { unwrap } from './response';
import { appConfig } from '@/config/env';
import type { ApiEnvelope, CursorPage } from '@/types/api';
import type { Post } from '@/types/post';

export type ExploreType = 'all' | 'posts' | 'reels' | 'images' | 'videos';
export type ExploreSort = 'recent' | 'trending';

export interface ExploreQuery {
  type?: ExploreType;
  sort?: ExploreSort;
  q?: string;
  hashtag?: string;
}

export const feedService = {
  async getFeed(cursor?: string | null, limit = appConfig.feedPageSize): Promise<CursorPage<Post>> {
    const response = await apiClient.get<ApiEnvelope<CursorPage<Post>>>('/feed', {
      params: { cursor: cursor ?? undefined, limit },
    });
    return unwrap(response);
  },

  async getExplore(
    cursor?: string | null,
    limit = appConfig.explorePageSize,
    query: ExploreQuery = {},
  ): Promise<CursorPage<Post>> {
    const response = await apiClient.get<ApiEnvelope<CursorPage<Post>>>('/explore', {
      params: {
        cursor: cursor ?? undefined,
        limit,
        type: query.type && query.type !== 'all' ? query.type : undefined,
        sort: query.sort && query.sort !== 'recent' ? query.sort : undefined,
        q: query.q?.trim() || undefined,
        hashtag: query.hashtag?.trim() || undefined,
      },
    });
    return unwrap(response);
  },
};
