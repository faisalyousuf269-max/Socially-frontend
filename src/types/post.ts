import type { UserSummary } from './user';

export type PostVisibility = 'public' | 'followers';
export type PostKind = 'post' | 'reel';

export interface PostCover {
  url: string;
  thumbnailUrl?: string | null;
  publicId: string;
  width?: number;
  height?: number;
}

export interface PostMedia {
  id?: string;
  url: string;
  thumbnailUrl?: string | null;
  publicId?: string;
  type: 'image' | 'video';
  width?: number;
  height?: number;
  duration?: number;
  format?: string;
  alt?: string;
}

export interface Post {
  id: string;
  author: UserSummary;
  kind?: PostKind;
  isReel?: boolean;
  caption: string;
  media: PostMedia[];
  cover?: PostCover | null;
  thumbnailUrl?: string | null;
  hashtags: string[];
  location?: string | null;
  visibility?: PostVisibility;
  commentsEnabled?: boolean;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  isSaved: boolean;
  commentsPreview?: Comment[];
  createdAt: string;
  updatedAt?: string;
}

export interface Comment {
  id: string;
  postId: string;
  author: UserSummary;
  text: string;
  parentId?: string | null;
  likesCount: number;
  isLiked: boolean;
  createdAt: string;
  replies?: Comment[];
}

export interface CommentPage {
  items: Comment[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface CreatePostPayload {
  caption: string;
  media: Array<{
    url: string;
    publicId?: string;
    type: 'image' | 'video';
    width?: number;
    height?: number;
  }>;
  cover?: {
    url: string;
    publicId: string;
  };
  location?: string;
  visibility?: PostVisibility;
}

export interface UploadedAsset {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
  resourceType: 'image' | 'video';
  duration?: number | null;
}

export type UploadPurpose = 'post' | 'avatar' | 'story' | 'reel' | 'voice';

export interface UploadAuthorization {
  cloudName: string;
  uploadUrl: string;
  fields: Record<string, string>;
  purpose: UploadPurpose;
  resourceType: 'image' | 'video';
  maxBytes: number;
  maxMb: number;
  chunkSizeBytes: number;
  expiresAt: string;
}
