import type { AuthUser } from './auth';
import type { Post } from './post';

export interface AdminMetric {
  value: number;
  changePercent?: number;
}

export interface AdminStats {
  users: {
    total: number;
    newThisWeek: number;
    activeToday: number;
  };
  posts: {
    total: number;
    newThisWeek: number;
  };
  reports: {
    open: number;
    resolvedThisWeek: number;
  };
  engagement: {
    likes: number;
    comments: number;
  };
}

export interface AdminUser {
  id: string;
  name: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  role: AuthUser['role'];
  status: 'active' | 'suspended' | 'deactivated';
  isVerified: boolean;
  postsCount: number;
  followersCount: number;
  createdAt: string;
}

export interface AdminUserPage {
  items: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminPost extends Post {
  status: 'published' | 'hidden' | 'removed';
  reportsCount: number;
}

export interface AdminPostPage {
  items: AdminPost[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';
export type ReportTargetType = 'post' | 'user' | 'comment';

export interface Report {
  id: string;
  reporter: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string | null;
  };
  targetType: ReportTargetType;
  targetId: string;
  targetPreview: string | null;
  reason: string;
  status: ReportStatus;
  createdAt: string;
  resolvedAt: string | null;
}

export interface AdminReportPage {
  items: Report[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AnalyticsPoint {
  date: string;
  users: number;
  posts: number;
  engagements: number;
}

export interface AdminAnalytics {
  range: string;
  totals: {
    users: number;
    posts: number;
    likes: number;
    comments: number;
    reports: number;
  };
  series: AnalyticsPoint[];
  topHashtags: Array<{ name: string; postCount: number }>;
}

export interface AdminSettings {
  siteName: string;
  supportEmail: string;
  registrationOpen: boolean;
  maintenanceMode: boolean;
  maxUploadSizeMb: number;
  autoModeration: boolean;
}

export interface AdminListQuery {
  page?: number;
  search?: string;
  status?: string;
  limit?: number;
}
