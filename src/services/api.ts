import axios, { type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import { normalizeApiError } from '@/utils/api-error';

interface RetryRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const refreshClient = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  timeout: 20000,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

export const apiClient = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  timeout: 20000,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

const authExemptPaths = [
  '/auth/login',
  '/auth/admin/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/accounts',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
  '/auth/resend-verification',
];

let refreshPromise: Promise<void> | null = null;

function isAuthExempt(url?: string): boolean {
  if (!url) return false;
  return authExemptPaths.some((path) => url.includes(path));
}

async function refreshSessionOnce(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post('/auth/refresh')
      .then(() => undefined)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(normalizeApiError(error));
    }

    const original = error.config as RetryRequestConfig | undefined;
    const status = error.response?.status;

    if (status === 401 && original && !original._retry && !isAuthExempt(original.url)) {
      original._retry = true;

      try {
        await refreshSessionOnce();
        return apiClient(original);
      } catch (refreshError) {
        const normalized = normalizeApiError(refreshError);
        // A network outage or a temporary server failure is not proof that the
        // session is invalid. Keep the local session and let the next request
        // retry instead of signing the user out.
        if (
          typeof window !== 'undefined' &&
          (normalized.status === 401 || normalized.status === 403)
        ) {
          window.dispatchEvent(new Event('socialy:session-expired'));
        }
        return Promise.reject(normalized);
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);

export function getApiBaseUrl(): string {
  return env.apiUrl;
}
