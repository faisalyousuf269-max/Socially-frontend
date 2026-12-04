/**
 * Small, typed window events used by the navigation chrome to ask the active
 * page for an in-place refresh. Keeping these in one module avoids duplicated
 * string literals and accidental listener leaks.
 */
export const HOME_REFRESH_EVENT = 'socialy:home-refresh';
export const REELS_REFRESH_EVENT = 'socialy:reels-refresh';

export function requestHomeRefresh(): void {
  window.dispatchEvent(new Event(HOME_REFRESH_EVENT));
}

export function onHomeRefresh(handler: () => void): () => void {
  window.addEventListener(HOME_REFRESH_EVENT, handler);
  return () => window.removeEventListener(HOME_REFRESH_EVENT, handler);
}

export function requestReelsRefresh(): void {
  window.dispatchEvent(new Event(REELS_REFRESH_EVENT));
}

export function onReelsRefresh(handler: () => void): () => void {
  window.addEventListener(REELS_REFRESH_EVENT, handler);
  return () => window.removeEventListener(REELS_REFRESH_EVENT, handler);
}

/** Fired after notification preferences are saved so live surfaces stay in sync. */
export const NOTIFICATION_PREFERENCES_EVENT = 'socialy:notification-preferences';

export function notifyNotificationPreferencesChanged(): void {
  window.dispatchEvent(new Event(NOTIFICATION_PREFERENCES_EVENT));
}

export function onNotificationPreferencesChanged(handler: () => void): () => void {
  window.addEventListener(NOTIFICATION_PREFERENCES_EVENT, handler);
  return () => window.removeEventListener(NOTIFICATION_PREFERENCES_EVENT, handler);
}
