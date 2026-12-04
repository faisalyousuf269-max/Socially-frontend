export type FollowStatus = 'none' | 'requested' | 'following' | 'self';

export interface UserSummary {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  isVerified: boolean;
  isPrivate: boolean;
  followStatus: FollowStatus;
}

export interface UserProfile extends UserSummary {
  bio: string | null;
  website: string | null;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  canViewContent: boolean;
  createdAt: string;
}

export interface UserListPage {
  items: UserSummary[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface UpdateProfilePayload {
  name: string;
  username: string;
  bio?: string;
  website?: string;
  avatarUrl?: string | null;
}

export interface FollowerUser extends UserSummary {
  isFollowedByMe?: boolean;
}

export interface FollowUpdateEvent {
  profileUserId: string;
  username?: string;
  followStatus: FollowStatus;
  followersCount?: number;
}
