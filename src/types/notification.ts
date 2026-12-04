import type { UserSummary } from './user';

export type NotificationType = 'follow' | 'like' | 'comment' | 'reply' | 'mention' | 'missed_call' | 'follow_request';

export type NotificationPostType = 'image' | 'carousel' | 'reel';

export interface NotificationPostMedia {
  url: string;
  type?: 'image' | 'video';
  thumbnailUrl?: string | null;
}

export interface SocialNotification {
  id: string;
  type: NotificationType;
  actor: UserSummary;
  post?: {
    id: string;
    postType?: NotificationPostType;
    isReel?: boolean;
    mediaType?: 'image' | 'video' | null;
    mediaUrl?: string | null;
    thumbnailUrl: string | null;
    coverUrl?: string | null;
    media?: NotificationPostMedia[];
    cover?: {
      url: string;
      thumbnailUrl?: string | null;
    } | null;
  } | null;
  commentText?: string | null;
  conversationId?: string | null;
  callId?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPage {
  items: SocialNotification[];
  nextCursor: string | null;
  hasMore: boolean;
  unreadCount: number;
}
