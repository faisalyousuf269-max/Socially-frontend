import { apiClient } from './api';
import { unwrap } from './response';
import { appConfig } from '@/config/env';
import type { ApiEnvelope } from '@/types/api';
import type { SearchResults, SearchSuggestion, TrendingResults } from '@/types/discovery';

export const searchService = {
  async search(query: string, cursor?: string | null, limit = appConfig.searchLimit): Promise<SearchResults> {
    const response = await apiClient.get<ApiEnvelope<SearchResults>>('/search', {
      params: { q: query, cursor: cursor ?? undefined, limit },
    });
    return unwrap(response);
  },

  async getSuggestions(query: string, limit = 6): Promise<SearchSuggestion> {
    const response = await apiClient.get<ApiEnvelope<SearchSuggestion>>('/search/suggestions', {
      params: { q: query, limit },
    });
    return unwrap(response);
  },

  async getTrending(): Promise<TrendingResults> {
    const response = await apiClient.get<ApiEnvelope<TrendingResults>>('/search/trending');
    return unwrap(response);
  },

  async getDiscoverUsers(limit = 5): Promise<SearchSuggestion> {
    const response = await apiClient.get<ApiEnvelope<SearchSuggestion>>('/search/discover', {
      params: { limit },
    });
    return unwrap(response);
  },
};
