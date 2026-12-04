import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope } from '@/types/api';
import type {
  CloseFriendsPayload,
  CreateStoryPayload,
  Story,
  StoryFeed,
  StoryViewerList,
  StoryViewerQuery,
} from '@/types/story';
import type { UserSummary } from '@/types/user';

export const storiesService = {
  async getFeed(): Promise<StoryFeed> {
    const response = await apiClient.get<ApiEnvelope<StoryFeed>>('/stories/feed');
    return unwrap(response);
  },

  async getMine(): Promise<{ stories: Story[] }> {
    const response = await apiClient.get<ApiEnvelope<{ stories: Story[] }>>('/stories/me');
    return unwrap(response);
  },

  async getStory(storyId: string): Promise<{ story: Story }> {
    const response = await apiClient.get<ApiEnvelope<{ story: Story }>>(
      `/stories/${encodeURIComponent(storyId)}`,
    );
    return unwrap(response);
  },

  async createStory(payload: CreateStoryPayload): Promise<{ story: Story }> {
    const response = await apiClient.post<ApiEnvelope<{ story: Story }>>('/stories', payload);
    return unwrap(response);
  },

  async recordView(storyId: string): Promise<{ viewed: boolean; viewCount: number }> {
    const response = await apiClient.post<ApiEnvelope<{ viewed: boolean; viewCount: number }>>(
      `/stories/${encodeURIComponent(storyId)}/view`,
    );
    return unwrap(response);
  },

  async getViewers(
    storyId: string,
    query: StoryViewerQuery = {},
  ): Promise<StoryViewerList> {
    const response = await apiClient.get<ApiEnvelope<StoryViewerList>>(
      `/stories/${encodeURIComponent(storyId)}/viewers`,
      {
        params: {
          cursor: query.cursor ?? undefined,
          limit: query.limit,
          search: query.search?.trim() || undefined,
        },
      },
    );
    return unwrap(response);
  },

  async deleteStory(storyId: string): Promise<void> {
    await apiClient.delete(`/stories/${encodeURIComponent(storyId)}`);
  },

  async getCloseFriends(): Promise<CloseFriendsPayload> {
    const response = await apiClient.get<ApiEnvelope<CloseFriendsPayload>>('/stories/close-friends');
    return unwrap(response);
  },

  async addCloseFriend(username: string): Promise<{ user: UserSummary }> {
    const response = await apiClient.post<ApiEnvelope<{ user: UserSummary }>>(
      `/stories/close-friends/${encodeURIComponent(username)}`,
    );
    return unwrap(response);
  },

  async removeCloseFriend(username: string): Promise<void> {
    await apiClient.delete(`/stories/close-friends/${encodeURIComponent(username)}`);
  },
};
