import { useCallback, useEffect, useState } from 'react';
import {
  AtSign,
  Bell,
  BellOff,
  BellRing,
  Heart,
  Info,
  MessageCircle,
  Monitor,
  Phone,
  Send,
  Smartphone,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { SettingCard } from '@/components/settings/SettingCard';
import { Skeleton } from '@/components/ui/Skeletons';
import { Switch } from '@/components/ui/Switch';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { settingsService } from '@/services/settings.service';
import {
  getPermissionState,
  getPushSupport,
  isIosDevice,
  pushService,
} from '@/services/push.service';
import { toastError, toastSuccess } from '@/store/toast.store';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage } from '@/utils/api-error';
import { timeAgo } from '@/utils/format';
import { notifyNotificationPreferencesChanged } from '@/utils/refresh-events';
import type { NotificationPreferences, PushDevice } from '@/types/settings';

const categories = [
  {
    key: 'messages',
    label: 'Direct messages',
    description: 'New messages and posts shared with you',
    icon: MessageCircle,
  },
  {
    key: 'likes',
    label: 'Likes',
    description: 'When someone likes your post or comment',
    icon: Heart,
  },
  {
    key: 'comments',
    label: 'Comments and replies',
    description: 'New comments on your posts and replies to you',
    icon: MessageCircle,
  },
  {
    key: 'follows',
    label: 'New followers',
    description: 'People who follow you or request to follow you',
    icon: UserPlus,
  },
  {
    key: 'mentions',
    label: 'Mentions',
    description: 'When someone mentions your username',
    icon: AtSign,
  },
  {
    key: 'calls',
    label: 'Calls',
    description: 'Incoming and missed audio or video calls',
    icon: Phone,
  },
  {
    key: 'stories',
    label: 'Stories',
    description: 'New stories from people you follow',
    icon: Sparkles,
  },
] as const;

type CategoryKey = (typeof categories)[number]['key'];
type PreferenceKey = CategoryKey | 'messagePreviews' | 'inApp';

export default function NotificationsPage() {
  useDocumentTitle('Notifications settings');
  const support = getPushSupport();
  const [permission, setPermission] = useState(getPermissionState());
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [devices, setDevices] = useState<PushDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [masterBusy, setMasterBusy] = useState(false);
  const [savingKey, setSavingKey] = useState<PreferenceKey | null>(null);
  const [testing, setTesting] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<PushDevice | null>(null);
  const [removing, setRemoving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const pushSupported = support === 'supported';
  const currentDevice = devices.find((device) => device.isCurrent) ?? null;
  const masterOn = Boolean(preferences?.push && devices.length > 0);
  const canAddThisDevice =
    Boolean(preferences?.push) &&
    devices.length > 0 &&
    !currentDevice &&
    pushSupported &&
    permission !== 'denied';

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextPreferences, nextDevices] = await Promise.all([
        settingsService.getNotificationPreferences(),
        pushService.getDevices().catch(() => []),
      ]);
      setPreferences(nextPreferences);
      setDevices(nextDevices);
      setPermission(getPermissionState());
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const enablePush = async () => {
    if (masterBusy) return;
    setMasterBusy(true);
    try {
      await pushService.enable();
      const updated = await settingsService.updateNotificationPreferences({ push: true });
      setPreferences(updated);
      setDevices(await pushService.getDevices());
      setPermission(getPermissionState());
      toastSuccess(
        'Push notifications enabled',
        'This device is now registered to receive SOCIALY notifications.',
      );
    } catch (caught) {
      setPermission(getPermissionState());
      toastError('Could not enable push notifications', getErrorMessage(caught));
    } finally {
      setMasterBusy(false);
    }
  };

  const disablePush = async () => {
    if (masterBusy) return;
    setMasterBusy(true);
    try {
      // Turning the account preference off stops delivery on every device while
      // keeping the browser subscription ready for an instant re-enable.
      const updated = await settingsService.updateNotificationPreferences({ push: false });
      setPreferences(updated);
      toastSuccess(
        'Push notifications disabled',
        'Your connected devices will no longer receive push notifications.',
      );
    } catch (caught) {
      toastError('Could not disable push notifications', getErrorMessage(caught));
      void load();
    } finally {
      setMasterBusy(false);
    }
  };

  const toggleMaster = (next: boolean) => {
    if (next) {
      void enablePush();
    } else {
      void disablePush();
    }
  };

  const toggleCategory = async (key: CategoryKey) => {
    if (!preferences || savingKey) return;
    setSavingKey(key);
    try {
      const updated = await settingsService.updateNotificationPreferences({
        [key]: !preferences[key],
      });
      setPreferences(updated);
      notifyNotificationPreferencesChanged();
    } catch (caught) {
      toastError('Could not save notification preference', getErrorMessage(caught));
    } finally {
      setSavingKey(null);
    }
  };

  const toggleDelivery = async (
    key: 'messagePreviews' | 'inApp',
  ) => {
    if (!preferences || savingKey) return;
    setSavingKey(key);
    try {
      const updated = await settingsService.updateNotificationPreferences({
        [key]: !preferences[key],
      });
      setPreferences(updated);
      notifyNotificationPreferencesChanged();
    } catch (caught) {
      toastError('Could not save notification preference', getErrorMessage(caught));
    } finally {
      setSavingKey(null);
    }
  };

  const sendTest = async () => {
    if (testing) return;
    setTesting(true);
    try {
      const result = await pushService.sendTest();
      toastSuccess(
        'Test notification sent',
        `Delivered to ${result.sent} ${result.sent === 1 ? 'device' : 'devices'}.`,
      );
    } catch (caught) {
      toastError('Test notification failed', getErrorMessage(caught));
    } finally {
      setTesting(false);
    }
  };

  const removeDevice = async () => {
    if (!removeTarget || removing) return;
    setRemoving(true);
    try {
      if (removeTarget.isCurrent) {
        await pushService.disable();
      } else {
        await pushService.removeDevice(removeTarget.id);
      }
      const remaining = await pushService.getDevices().catch(() => []);
      setDevices(remaining);
      if (remaining.length === 0) {
        const updated = await settingsService.updateNotificationPreferences({ push: false });
        setPreferences(updated);
      }
      toastSuccess('Device removed', 'It will no longer receive SOCIALY push notifications.');
      setRemoveTarget(null);
    } catch (caught) {
      toastError('Could not remove device', getErrorMessage(caught));
    } finally {
      setRemoving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-48 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
        <Skeleton className="h-40 rounded-3xl" />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => setReloadKey((value) => value + 1)}
      />
    );
  }

  return (
    <div className="space-y-5">
      <SettingCard
        title="Push notifications"
        description="Get native notifications on this device. Delivery while SOCIALY is not open depends on your browser and platform."
        icon={<BellRing className="h-4 w-4" />}
      >
        <Switch
          checked={masterOn}
          onChange={toggleMaster}
          loading={masterBusy}
          disabled={!pushSupported || permission === 'denied'}
          label="Push notifications"
          description={
            pushSupported
              ? 'Allow alerts on your connected devices. Permission is requested only when you turn this on.'
              : 'This browser context cannot receive push notifications.'
          }
        />

        {canAddThisDevice && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-canvas/40 px-3.5 py-3">
            <p className="min-w-0 flex-1 text-[11px] leading-relaxed text-muted">
              This account has notifications on, but this device is not registered.
            </p>
            <Button size="sm" onClick={() => void enablePush()} loading={masterBusy}>
              Enable on this device
            </Button>
          </div>
        )}

        {permission === 'denied' && (
          <div className="mt-3 rounded-2xl border border-danger/20 bg-danger/5 p-3.5">
            <div className="flex items-start gap-2.5">
              <BellOff className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-ink">Notifications are blocked</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  Allow notifications for SOCIALY in your browser or device settings, then reload
                  this page.
                </p>
                {isIosDevice() ? (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                    On iPhone, open iOS Settings → Notifications → SOCIALY and turn on Allow
                    Notifications.
                  </p>
                ) : (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                    Desktop: select the site settings icon in the address bar → Notifications →
                    Allow. Android Chrome: Chrome menu → Settings → Site settings → Notifications.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {masterOn && preferences?.push && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              loading={testing}
              onClick={() => void sendTest()}
              leftIcon={<Send className="h-3.5 w-3.5" />}
            >
              Send test notification
            </Button>
            <span className="text-[11px] text-muted">
              {devices.length} {devices.length === 1 ? 'device' : 'devices'} connected
            </span>
          </div>
        )}
      </SettingCard>

      {support === 'ios-needs-install' && (
        <SettingCard
          title="Add SOCIALY to your Home Screen"
          description="iPhone and iPad can deliver Web Push only to installed Home Screen web apps (iOS 16.4+)."
          icon={<Smartphone className="h-4 w-4" />}
        >
          <ol className="list-decimal space-y-2 pl-5 text-[12px] leading-relaxed text-muted">
            <li>Open SOCIALY in Safari.</li>
            <li>
              Tap the Share button, then choose <span className="font-semibold text-ink">Add to Home Screen</span>.
            </li>
            <li>
              If iOS offers <span className="font-semibold text-ink">Open as Web App</span>, leave it on.
            </li>
            <li>Open SOCIALY from the Home Screen icon.</li>
            <li>Return to this page and turn on push notifications.</li>
          </ol>
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-brand/5 p-3 text-[11px] leading-relaxed text-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            <span>
              iOS uses WebKit for every browser, so Chrome on iPhone has the same requirement as
              Safari.
            </span>
          </div>
        </SettingCard>
      )}

      {support === 'unsupported' && (
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
          <p className="text-[12px] leading-relaxed text-muted">
            This browser does not support Web Push. Try the latest Chrome, Edge, Firefox, or Safari
            16.4+.
          </p>
        </div>
      )}

      {support === 'insecure' && (
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
          <p className="text-[12px] leading-relaxed text-muted">
            Push notifications require a secure connection. Open SOCIALY over HTTPS (or localhost)
            to enable them.
          </p>
        </div>
      )}

      <SettingCard
        title="What you get notified about"
        description="These preferences apply to this account across all of its devices."
        icon={<Bell className="h-4 w-4" />}
      >
        {!masterOn && (
          <p className="mb-1 rounded-xl bg-canvas/60 px-3 py-2 text-[11px] leading-relaxed text-muted">
            Push is currently off on this device. You can still prepare your preferences below.
          </p>
        )}
        <div className="divide-y divide-line">
          {categories.map((category) => {
            const Icon = category.icon;
            return (
              <div key={category.key} className="flex items-start gap-3">
                <span className="mt-4 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <Switch
                    checked={Boolean(preferences?.[category.key])}
                    onChange={() => void toggleCategory(category.key)}
                    loading={savingKey === category.key}
                    disabled={!preferences || savingKey !== null}
                    label={category.label}
                    description={category.description}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </SettingCard>

      <SettingCard
        title="Alerts and privacy"
        description="Control how message alerts appear while you are using SOCIALY."
        icon={<Bell className="h-4 w-4" />}
      >
        <div className="divide-y divide-line">
          <Switch
            checked={preferences?.inApp !== false}
            onChange={() => void toggleDelivery('inApp')}
            loading={savingKey === 'inApp'}
            disabled={!preferences || savingKey !== null}
            label="In-app message alerts"
            description="Show the animated popup when a new message arrives while SOCIALY is open."
          />
          <Switch
            checked={preferences?.messagePreviews !== false}
            onChange={() => void toggleDelivery('messagePreviews')}
            loading={savingKey === 'messagePreviews'}
            disabled={!preferences || savingKey !== null}
            label="Show message previews"
            description="Include the message text in popups and push notifications. Turn this off to only see who messaged you."
          />
        </div>
      </SettingCard>

      <SettingCard
        title="Connected devices"
        description="Each device that can receive push notifications for this account."
        icon={<Monitor className="h-4 w-4" />}
      >
        {devices.length === 0 ? (
          <p className="text-[12px] leading-relaxed text-muted">
            No devices are registered yet. Enable push notifications above to add this one.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {devices.map((device) => (
              <li key={device.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-line/50 text-muted">
                    {device.platform === 'iPhone' || device.platform === 'iPad' || device.platform === 'Android' ? (
                      <Smartphone className="h-4 w-4" />
                    ) : (
                      <Monitor className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-ink">
                      <span className="truncate">{device.deviceLabel}</span>
                      {device.isCurrent && <Badge variant="success">This device</Badge>}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Last active {timeAgo(device.lastUsedAt)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setRemoveTarget(device)}
                  aria-label={`Remove ${device.deviceLabel}`}
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}

        {devices.length > 1 && (
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            Removing a device only stops notifications there. Your account stays signed in
            elsewhere.
          </p>
        )}
      </SettingCard>

      <ConfirmDialog
        open={removeTarget !== null}
        title="Remove this device?"
        description={
          removeTarget
            ? `${removeTarget.deviceLabel} will stop receiving SOCIALY push notifications. You can add it again by enabling notifications on that device.`
            : ''
        }
        confirmLabel="Remove device"
        loading={removing}
        danger
        onConfirm={() => void removeDevice()}
        onClose={() => {
          if (!removing) setRemoveTarget(null);
        }}
      />
    </div>
  );
}
