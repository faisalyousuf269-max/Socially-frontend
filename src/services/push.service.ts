import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope, MessageResponse } from '@/types/api';
import type { PushDevice, PushDeliveryResult } from '@/types/settings';

export type PushSupport =
  | 'supported'
  | 'unsupported'
  | 'insecure'
  | 'ios-needs-install';

interface PushConfig {
  enabled: boolean;
  publicKey: string | null;
}

const SERVICE_WORKER_URL = '/sw.js';

function urlBase64ToUint8Array(value: string): Uint8Array {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const decoded = window.atob(base64);
  const bytes = new Uint8Array(decoded.length);
  for (let index = 0; index < decoded.length; index += 1) {
    bytes[index] = decoded.charCodeAt(index);
  }
  return bytes;
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isStandaloneApp(): boolean {
  if (typeof window === 'undefined') return false;
  const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    navigatorWithStandalone.standalone === true
  );
}

function parseVersion(match: RegExpMatchArray | null): { major: number; minor: number } | null {
  if (!match) return null;
  return { major: Number(match[1]), minor: Number(match[2]) };
}

function getIosVersion(): { major: number; minor: number } | null {
  if (typeof navigator === 'undefined') return null;
  return parseVersion(
    navigator.userAgent.match(/(?:iPhone|iPad|iPod).*?OS (\d+)[_.](\d+)/i),
  );
}

// iPadOS reports a desktop Mac user agent, so fall back to the Safari version.
function getSafariVersion(): { major: number; minor: number } | null {
  if (typeof navigator === 'undefined') return null;
  return parseVersion(navigator.userAgent.match(/Version\/(\d+)[.](\d+)/i));
}

export function getPushSupport(): PushSupport {
  if (typeof window === 'undefined') return 'unsupported';
  // Web Push reached iOS/iPadOS Safari in 16.4, and only for Home Screen web
  // apps. Older iOS versions cannot subscribe at all, even after installing.
  if (isIosDevice()) {
    const iosVersion = getIosVersion() ?? getSafariVersion();
    if (
      iosVersion &&
      (iosVersion.major < 16 || (iosVersion.major === 16 && iosVersion.minor < 4))
    ) {
      return 'unsupported';
    }
    // Safari does not always expose PushManager in a normal tab, so install
    // guidance comes before the capability check.
    if (!isStandaloneApp()) return 'ios-needs-install';
  }
  if (
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window)
  ) {
    return 'unsupported';
  }
  if (!window.isSecureContext) return 'insecure';
  return 'supported';
}

export function getPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

function platformLabel(): string {
  const userAgent = navigator.userAgent;
  if (/iPhone|iPod/.test(userAgent)) return 'iPhone';
  if (/iPad/.test(userAgent)) return 'iPad';
  if (/Android/.test(userAgent)) return 'Android';
  if (/Windows/.test(userAgent)) return 'Windows';
  if (/Macintosh|Mac OS X/.test(userAgent)) return 'macOS';
  if (/Linux/.test(userAgent)) return 'Linux';
  return 'device';
}

async function registerServiceWorker(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register(SERVICE_WORKER_URL, {
    scope: '/',
    updateViaCache: 'none',
  });
}

async function getExistingSubscription(): Promise<PushSubscription | null> {
  if (!('serviceWorker' in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return null;
  return registration.pushManager.getSubscription();
}

async function saveSubscription(subscription: PushSubscription): Promise<PushDevice> {
  const json = subscription.toJSON();
  const response = await apiClient.post<ApiEnvelope<{ device: PushDevice }>>(
    '/push/subscriptions',
    {
      endpoint: subscription.endpoint,
      expirationTime: json.expirationTime ?? null,
      keys: {
        p256dh: json.keys?.p256dh,
        auth: json.keys?.auth,
      },
      deviceLabel: `This ${platformLabel()}`,
    },
  );
  return unwrap(response).device;
}

export const pushService = {
  async getConfig(): Promise<PushConfig> {
    const response = await apiClient.get<ApiEnvelope<PushConfig>>('/push/public-key');
    return unwrap(response);
  },

  /**
   * Registers the service worker even before permission is granted. This lets
   * installed PWAs update the worker and lets the app detect an existing
   * browser subscription without prompting the user.
   */
  async ensureServiceWorker(): Promise<ServiceWorkerRegistration | null> {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
    try {
      const existing = await navigator.serviceWorker.getRegistration();
      if (existing) return existing;
      return await registerServiceWorker();
    } catch {
      return null;
    }
  },

  async hasActiveSubscription(): Promise<boolean> {
    return Boolean(await getExistingSubscription().catch(() => null));
  },

  async enable(): Promise<PushDevice> {
    if (getPushSupport() !== 'supported') {
      throw new Error('Push notifications are not available in this browser context.');
    }

    if (Notification.permission === 'denied') {
      throw new Error(
        'Notifications are blocked for SOCIALY. Allow them in your browser site settings and try again.',
      );
    }

    // Start the config request before asking for permission so the permission
    // call stays inside the original user gesture on iOS Safari. The extra
    // catch prevents an unhandled rejection if permission is denied early.
    const configPromise = this.getConfig();
    configPromise.catch(() => undefined);

    let permission: NotificationPermission = Notification.permission;
    if (permission === 'default') {
      permission = await Notification.requestPermission();
    }
    if (permission !== 'granted') {
      throw new Error('Notification permission was not granted.');
    }

    const config = await configPromise;
    if (!config.enabled || !config.publicKey) {
      throw new Error('Push notifications are not configured on the server yet.');
    }

    const registration = await registerServiceWorker();
    await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(config.publicKey),
      });
    }

    try {
      return await saveSubscription(subscription);
    } catch (error) {
      // Do not leave an untracked browser subscription behind.
      await subscription.unsubscribe().catch(() => undefined);
      throw error;
    }
  },

  async disable(): Promise<void> {
    const subscription = await getExistingSubscription();
    if (!subscription) return;

    try {
      await apiClient.delete<ApiEnvelope<MessageResponse>>('/push/subscriptions', {
        params: { endpoint: subscription.endpoint },
      });
    } finally {
      await subscription.unsubscribe().catch(() => undefined);
    }
  },

  /**
   * Re-attaches this browser's existing push channel to the account that is now
   * signed in. This runs after account switches and session restores so a
   * shared device only receives notifications for its active account.
   */
  async syncExistingSubscription(): Promise<boolean> {
    if (getPushSupport() !== 'supported') return false;
    if (Notification.permission !== 'granted') return false;

    const subscription = await getExistingSubscription();
    if (!subscription) return false;

    await saveSubscription(subscription);
    return true;
  },

  async getDevices(): Promise<PushDevice[]> {
    const subscription = await getExistingSubscription();
    const response = await apiClient.get<ApiEnvelope<{ devices: PushDevice[] }>>(
      '/push/subscriptions',
      { params: { endpoint: subscription?.endpoint ?? undefined } },
    );
    return unwrap(response).devices;
  },

  async removeDevice(deviceId: string): Promise<void> {
    await apiClient.delete<ApiEnvelope<MessageResponse>>(
      `/push/subscriptions/${encodeURIComponent(deviceId)}`,
    );
  },

  async sendTest(): Promise<PushDeliveryResult> {
    const response = await apiClient.post<ApiEnvelope<PushDeliveryResult>>('/push/test');
    return unwrap(response);
  },
};
