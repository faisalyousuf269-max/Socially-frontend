import type { Post } from './post';
import type { UserSummary } from './user';

export interface Hashtag {
  name: string;
  postCount: number;
  isTrending?: boolean;
}

export interface SearchResults {
  users: UserSummary[];
  hashtags: Hashtag[];
  posts: Post[];
  nextCursor?: string | null;
  hasMore?: boolean;
}

export interface SearchSuggestion {
  users: UserSummary[];
  hashtags: Hashtag[];
}

export interface TrendingResults {
  hashtags: Hashtag[];
  users: UserSummary[];
}

export interface SavedCollection {
  id: string;
  name: string;
  postCount: number;
  coverUrl: string | null;
}
