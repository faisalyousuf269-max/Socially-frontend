export type UserRole = 'user' | 'admin' | 'super_admin';

export interface AuthUser {
  id: string;
  name: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  bio?: string | null;
  role: UserRole;
  emailVerified: boolean;
  isPrivate: boolean;
  createdAt: string;
}

export interface AuthResponse {
  user: AuthUser;
  requiresEmailVerification?: boolean;
  message?: string;
}

export interface RegisterResult {
  user: AuthUser | null;
  requiresEmailVerification: boolean;
  message: string;
}

export interface ConnectedAccount {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  emailVerified: boolean;
  isPrivate: boolean;
  isActive: boolean;
  connectedAt: string;
  lastActiveAt: string;
}

export interface ConnectedAccountsResult {
  accounts: ConnectedAccount[];
  activeAccountId: string | null;
}

export interface SwitchAccountResult extends ConnectedAccountsResult {
  user: AuthUser;
}

export interface LogoutResult extends ConnectedAccountsResult {
  message: string;
  user: AuthUser | null;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  username: string;
  email: string;
  password: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
}

export interface VerifyEmailPayload {
  token: string;
}

export interface ResendVerificationPayload {
  email: string;
}
