import type { UserSummary } from './user';

export type ThemePreference = 'light' | 'dark';

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  likes: boolean;
  comments: boolean;
  follows: boolean;
  mentions: boolean;
  messages: boolean;
  calls: boolean;
  stories: boolean;
  messagePreviews: boolean;
  inApp: boolean;
}

export interface PrivacyPreferences {
  isPrivate: boolean;
  showActivityStatus: boolean;
  allowMentions: 'everyone' | 'followers' | 'nobody';
  allowTags: 'everyone' | 'followers' | 'nobody';
}

export interface UserPreferences {
  theme: ThemePreference;
  notifications: NotificationPreferences;
}

export interface PushDevice {
  id: string;
  deviceLabel: string;
  platform: string | null;
  browser: string | null;
  createdAt: string;
  lastUsedAt: string;
  isCurrent: boolean;
}

export interface PushDeliveryResult {
  sent: number;
  failed: number;
  removed: number;
  skipped: number;
}

export interface SessionInfo {
  id: string;
  device: string;
  browser: string;
  location: string | null;
  ipAddress: string | null;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface BlockedUser {
  id: string;
  user: UserSummary;
  blockedAt: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface DeactivateAccountPayload {
  password: string;
}

export interface DeleteAccountPayload {
  password: string;
  confirmation: string;
}
