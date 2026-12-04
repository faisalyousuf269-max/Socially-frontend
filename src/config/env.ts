const rawApiUrl = import.meta.env.VITE_API_URL as string | undefined;
const rawSocketUrl = import.meta.env.VITE_SOCKET_URL as string | undefined;

function normalizeBaseUrl(value: string | undefined): string {
  if (!value) return '/api';
  return value.replace(/\/+$/, '');
}

// Session cookies are HttpOnly and scoped to whatever origin serves the API, so
// they are only stored when the API is same-site with the app. iOS WebKit
// (Safari and every iOS browser, Chrome included) drops cross-site cookies, so a
// cross-origin VITE_API_URL silently loses the session after sign-in or email
// verification. Production therefore always calls the API through this origin;
// the /api rewrite in vercel.json proxies it to the backend deployment.
const apiUrl = import.meta.env.PROD ? '/api' : normalizeBaseUrl(rawApiUrl);

export const env = {
  apiUrl,
  socketUrl: rawSocketUrl ? rawSocketUrl.replace(/\/+$/, '') : '',
  appName: 'SOCIALY',
  isProduction: import.meta.env.PROD,
} as const;

export const appConfig = {
  feedPageSize: 12,
  explorePageSize: 24,
  notificationsPageSize: 20,
  searchLimit: 20,
  maxPostImageBytes: 20 * 1024 * 1024,
  maxPostVideoBytes: 250 * 1024 * 1024,
  maxReelBytes: 500 * 1024 * 1024,
  maxStoryImageBytes: 20 * 1024 * 1024,
  maxStoryVideoBytes: 100 * 1024 * 1024,
  maxAvatarBytes: 10 * 1024 * 1024,
  acceptedImageTypes: ['image/jpeg', 'image/png', 'image/webp'] as readonly string[],
  acceptedVideoTypes: ['video/mp4', 'video/webm', 'video/quicktime'] as readonly string[],
  maxReelDurationSeconds: 90,
  maxPostImages: 10,
  maxCaptionLength: 2200,
} as const;
