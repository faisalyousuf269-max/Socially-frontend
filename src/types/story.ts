import type { UserSummary } from './user';

export type StoryAudience = 'public' | 'close_friends' | 'selected';

export interface StoryMedia {
  url: string;
  publicId: string;
  type: 'image' | 'video';
  width: number | null;
  height: number | null;
  duration: number | null;
}

export interface Story {
  id: string;
  author: UserSummary;
  media: StoryMedia;
  isOwner: boolean;
  viewedByMe: boolean;
  audience?: StoryAudience;
  audienceUserIds?: string[];
  viewCount?: number;
  createdAt: string;
  expiresAt: string;
}

export interface StoryGroup {
  user: UserSummary;
  isOwn: boolean;
  hasUnseen: boolean;
  latestAt: string | null;
  stories: Story[];
}

export interface StoryFeed {
  groups: StoryGroup[];
}

export interface StoryViewerEntry extends UserSummary {
  isFollowedByMe: boolean;
  followsYou: boolean;
  viewedAt: string;
}

export interface StoryViewerList {
  storyId: string;
  total: number;
  filteredTotal: number;
  viewers: StoryViewerEntry[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface StoryViewerQuery {
  cursor?: string;
  limit?: number;
  search?: string;
}

export interface CloseFriendsPayload {
  users: UserSummary[];
}

export interface CreateStoryPayload {
  media: {
    url: string;
    publicId: string;
    type: 'image' | 'video';
  };
  audience: StoryAudience;
  audienceUserIds?: string[];
}
