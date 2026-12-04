import { useCallback, useEffect, useState } from 'react';
import { AtSign, BellRing, Check, Heart, MessageCircle, Phone, Smartphone } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import {
  getPermissionState,
  getPushSupport,
  pushService,
} from '@/services/push.service';
import { settingsService } from '@/services/settings.service';
import { useAuthStore } from '@/store/auth.store';
import { toastError, toastSuccess } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import { notifyNotificationPreferencesChanged } from '@/utils/refresh-events';

const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

function storageKey(userId: string): string {
  return `socialy.push-onboarding.${userId}`;
}

function wasDismissedRecently(userId: string): boolean {
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { at?: number };
    return typeof parsed.at === 'number' && Date.now() - parsed.at < SNOOZE_MS;
  } catch {
    return false;
  }
}

const benefits = [
  { icon: MessageCircle, label: 'New messages and replies' },
  { icon: Phone, label: 'Incoming and missed calls' },
  { icon: Heart, label: 'Likes and comments on your posts' },
  { icon: AtSign, label: 'Mentions and new followers' },
];

/**
 * Explains the browser permission before it is requested, then asks the user to
 * enable push on this device. It never calls Notification.requestPermission()
 * without a tap on the enable button.
 */
export function PushOnboarding() {
  const userId = useAuthStore((state) => state.user?.id);
  const [mode, setMode] = useState<'enable' | 'install' | null>(null);
  const [busy, setBusy] = useState(false);

  const dismiss = useCallback(() => {
    if (userId) {
      try {
        window.localStorage.setItem(storageKey(userId), JSON.stringify({ at: Date.now() }));
      } catch {
        // Private browsing may block storage; the prompt can still be dismissed.
      }
    }
    setMode(null);
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setMode(null);
      return;
    }
    if (window.location.pathname.startsWith('/settings/notifications')) return;

    const support = getPushSupport();
    if (support !== 'supported' && support !== 'ios-needs-install') return;
    if (getPermissionState() === 'denied') return;
    if (wasDismissedRecently(userId)) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        const preferences = await settingsService
          .getNotificationPreferences()
          .catch(() => null);
        if (cancelled || !preferences || preferences.push === false) return;

        if (support === 'supported') {
          const alreadySubscribed = await pushService
            .hasActiveSubscription()
            .catch(() => false);
          if (cancelled || alreadySubscribed) return;
        }

        if (!cancelled) {
          setMode(support === 'ios-needs-install' ? 'install' : 'enable');
        }
      })();
    }, 1600);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [userId]);

  const enablePush = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await pushService.enable();
      await settingsService.updateNotificationPreferences({ push: true });
      notifyNotificationPreferencesChanged();
      toastSuccess(
        'Notifications are on',
        'This device will now receive SOCIALY alerts.',
      );
      dismiss();
    } catch (caught) {
      toastError('Could not enable notifications', getErrorMessage(caught));
      if (getPermissionState() === 'denied') dismiss();
    } finally {
      setBusy(false);
    }
  };

  const isInstall = mode === 'install';

  return (
    <Modal
      open={mode !== null}
      onClose={dismiss}
      title={isInstall ? 'Add SOCIALY to your Home Screen' : 'Stay in the loop'}
      description={
        isInstall
          ? 'On iPhone and iPad, Web Push works only when SOCIALY is installed as a Home Screen web app (iOS 16.4+).'
          : 'SOCIALY can alert this device about messages, calls and activity on your account. Nothing is sent until you turn notifications on.'
      }
      size="sm"
    >
      {isInstall ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-line bg-canvas/50 p-3.5">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <ol className="list-decimal space-y-2 pl-4 text-[12px] leading-relaxed text-muted">
              <li>Open SOCIALY in Safari.</li>
              <li>
                Tap Share, then choose{' '}
                <span className="font-semibold text-ink">Add to Home Screen</span>.
              </li>
              <li>
                If iOS offers <span className="font-semibold text-ink">Open as Web App</span>,
                leave it on.
              </li>
              <li>Open SOCIALY from the Home Screen and enable notifications in Settings.</li>
            </ol>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={dismiss}>
              Not now
            </Button>
            <Button onClick={dismiss} leftIcon={<Check className="h-4 w-4" />}>
              Got it
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <ul className="space-y-2.5">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <li key={benefit.label} className="flex items-center gap-2.5 text-[12.5px] text-ink">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  {benefit.label}
                </li>
              );
            })}
          </ul>
          <p className="text-[11.5px] leading-relaxed text-muted">
            Your browser will ask for permission next. You can change or revoke it at any time in
            SOCIALY settings or your browser site settings.
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={dismiss} disabled={busy}>
              Not now
            </Button>
            <Button
              onClick={() => void enablePush()}
              loading={busy}
              leftIcon={<BellRing className="h-4 w-4" />}
            >
              Enable notifications
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
