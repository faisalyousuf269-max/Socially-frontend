import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope, MessageResponse } from '@/types/api';
import type {
  AuthResponse,
  AuthUser,
  ConnectedAccountsResult,
  ForgotPasswordPayload,
  LoginPayload,
  LogoutResult,
  RegisterPayload,
  RegisterResult,
  ResendVerificationPayload,
  ResetPasswordPayload,
  SwitchAccountResult,
  VerifyEmailPayload,
} from '@/types/auth';

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const response = await apiClient.post<ApiEnvelope<AuthResponse>>('/auth/login', payload);
    return unwrap(response);
  },

  async adminLogin(payload: LoginPayload): Promise<AuthResponse> {
    const response = await apiClient.post<ApiEnvelope<AuthResponse>>('/auth/admin/login', payload);
    return unwrap(response);
  },

  async register(payload: RegisterPayload): Promise<RegisterResult> {
    const response = await apiClient.post<ApiEnvelope<AuthResponse>>('/auth/register', payload);
    const result = unwrap(response);
    return {
      user: result.user ?? null,
      requiresEmailVerification: result.requiresEmailVerification ?? false,
      message: 'Account created. Check your email to verify your address.',
    };
  },

  async me(): Promise<AuthUser> {
    const response = await apiClient.get<ApiEnvelope<{ user: AuthUser }>>('/auth/me');
    return unwrap(response).user;
  },

  async refresh(): Promise<AuthUser> {
    const response = await apiClient.post<ApiEnvelope<{ user: AuthUser }>>('/auth/refresh');
    return unwrap(response).user;
  },

  async getAccounts(): Promise<ConnectedAccountsResult> {
    const response = await apiClient.get<ApiEnvelope<ConnectedAccountsResult>>('/auth/accounts');
    return unwrap(response);
  },

  async switchAccount(accountId: string): Promise<SwitchAccountResult> {
    const response = await apiClient.post<ApiEnvelope<SwitchAccountResult>>(
      '/auth/accounts/switch',
      { accountId },
    );
    return unwrap(response);
  },

  async logout(accountId?: string): Promise<LogoutResult> {
    const response = await apiClient.post<ApiEnvelope<LogoutResult>>(
      '/auth/logout',
      accountId ? { accountId } : {},
    );
    return unwrap(response);
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<MessageResponse> {
    const response = await apiClient.post<ApiEnvelope<MessageResponse>>('/auth/forgot-password', payload);
    return unwrap(response);
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<MessageResponse> {
    const response = await apiClient.post<ApiEnvelope<MessageResponse>>('/auth/reset-password', payload);
    return unwrap(response);
  },

  async verifyEmail(payload: VerifyEmailPayload): Promise<MessageResponse> {
    const response = await apiClient.post<ApiEnvelope<MessageResponse>>('/auth/verify-email', payload);
    return unwrap(response);
  },

  async resendVerification(payload: ResendVerificationPayload): Promise<MessageResponse> {
    const response = await apiClient.post<ApiEnvelope<MessageResponse>>('/auth/resend-verification', payload);
    return unwrap(response);
  },
};
