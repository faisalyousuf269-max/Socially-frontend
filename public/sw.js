/* SOCIALY Web Push service worker. */
const DEFAULT_ICON = '/icon-192.png';
const DEFAULT_BADGE = '/badge-96.png';
const API_BASE = '/api';
const CALL_VIBRATION = [500, 250, 500, 250, 500];

function urlBase64ToUint8Array(value) {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const decoded = self.atob(base64);
  const bytes = new Uint8Array(decoded.length);
  for (let index = 0; index < decoded.length; index += 1) {
    bytes[index] = decoded.charCodeAt(index);
  }
  return bytes;
}

async function jsonRequest(path, options) {
  return fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    cache: 'no-store',
    ...options,
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      ...(options && options.headers ? options.headers : {}),
    },
  });
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let data = {};
      if (event.data) {
        try {
          data = event.data.json();
        } catch {
          data = { body: event.data.text() };
        }
      }

      const isCall = data.kind === 'call';
      const options = {
        body: data.body || '',
        icon: data.icon || DEFAULT_ICON,
        badge: data.badge || DEFAULT_BADGE,
        tag: data.tag || 'socialy',
        renotify: Boolean(data.renotify || isCall),
        requireInteraction: Boolean(data.requireInteraction || isCall),
        silent: false,
        timestamp: Number(data.timestamp) || Date.now(),
        vibrate: data.vibrate || (isCall ? CALL_VIBRATION : undefined),
        data: {
          url: data.url || '/',
          kind: data.kind || 'notification',
        },
      };

      await self.registration.showNotification(data.title || 'SOCIALY', options);
    })().catch(() => undefined),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  let target;
  try {
    target = new URL(event.notification.data?.url || '/', self.location.origin).href;
  } catch {
    target = new URL('/', self.location.origin).href;
  }

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of windows) {
        if (new URL(client.url).origin !== self.location.origin) continue;
        await client.focus();
        if (client.url !== target && 'navigate' in client) {
          try {
            await client.navigate(target);
          } catch {
            // Focus is still useful if navigation is blocked.
          }
        }
        return;
      }

      await self.clients.openWindow(target);
    })().catch(() => undefined),
  );
});

/**
 * Browsers rotate push endpoints. Re-subscribe and send the new endpoint to the
 * API, retiring the old one for the signed-in account. If the worker cannot
 * reach the API directly (for example a cross-origin dev API), notify open app
 * tabs so the frontend can repair the binding through its normal client.
 */
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      const oldEndpoint = event.oldSubscription?.endpoint || null;
      let subscription = event.newSubscription || null;

      if (!subscription) {
        const response = await jsonRequest('/push/public-key');
        if (!response.ok) throw new Error('PUSH_CONFIG_UNAVAILABLE');
        const body = await response.json();
        const publicKey = body?.data?.publicKey;
        if (!publicKey) throw new Error('PUSH_NOT_CONFIGURED');
        subscription = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const json = subscription.toJSON();
      const response = await jsonRequest('/push/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: subscription.endpoint,
          expirationTime: json.expirationTime ?? null,
          keys: {
            p256dh: json.keys?.p256dh,
            auth: json.keys?.auth,
          },
          previousEndpoint: oldEndpoint,
        }),
      });
      if (!response.ok) throw new Error('PUSH_RESUBSCRIBE_FAILED');
    })().catch(async () => {
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of windows) {
        client.postMessage({ type: 'PUSH_SUBSCRIPTION_CHANGED' });
      }
    }),
  );
});
