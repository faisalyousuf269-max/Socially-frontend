import { useEffect, useState } from 'react';
import { BellRing, Eye, LockKeyhole, Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { Skeleton } from '@/components/ui/Skeletons';
import { Switch } from '@/components/ui/Switch';
import { SettingCard } from '@/components/settings/SettingCard';
import { UnavailableNotice } from '@/components/settings/UnavailableNotice';
import { settingsService } from '@/services/settings.service';
import { toastError, toastSuccess } from '@/store/toast.store';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage, normalizeApiError } from '@/utils/api-error';
import type { NotificationPreferences, PrivacyPreferences } from '@/types/settings';

type ResourceStatus = 'loading' | 'ready' | 'missing' | 'error';

export default function PrivacyPage() {
  useDocumentTitle('Privacy');
  const [privacy, setPrivacy] = useState<PrivacyPreferences | null>(null);
  const [privacyStatus, setPrivacyStatus] = useState<ResourceStatus>('loading');
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [privacyReloadKey, setPrivacyReloadKey] = useState(0);
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  const [notifications, setNotifications] = useState<NotificationPreferences | null>(null);
  const [notificationStatus, setNotificationStatus] = useState<ResourceStatus>('loading');
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [notificationReloadKey, setNotificationReloadKey] = useState(0);
  const [savingNotifications, setSavingNotifications] = useState(false);

  useEffect(() => {
    let active = true;
    setPrivacyStatus('loading');
    setPrivacyError(null);

    settingsService
      .getPrivacy()
      .then((result) => {
        if (!active) return;
        setPrivacy(result);
        setPrivacyStatus('ready');
      })
      .catch((error) => {
        if (!active) return;
        const status = normalizeApiError(error).status;
        setPrivacyStatus(status === 404 || status === 501 ? 'missing' : 'error');
        setPrivacyError(getErrorMessage(error));
      });

    return () => {
      active = false;
    };
  }, [privacyReloadKey]);

  useEffect(() => {
    let active = true;
    setNotificationStatus('loading');
    setNotificationError(null);

    settingsService
      .getNotificationPreferences()
      .then((result) => {
        if (!active) return;
        setNotifications(result);
        setNotificationStatus('ready');
      })
      .catch((error) => {
        if (!active) return;
        const status = normalizeApiError(error).status;
        setNotificationStatus(status === 404 || status === 501 ? 'missing' : 'error');
        setNotificationError(getErrorMessage(error));
      });

    return () => {
      active = false;
    };
  }, [notificationReloadKey]);

  const updatePrivacy = <K extends keyof PrivacyPreferences>(key: K, value: PrivacyPreferences[K]) => {
    setPrivacy((current) => (current ? { ...current, [key]: value } : current));
  };

  const updateNotification = <K extends keyof NotificationPreferences>(
    key: K,
    value: NotificationPreferences[K],
  ) => {
    setNotifications((current) => (current ? { ...current, [key]: value } : current));
  };

  const savePrivacy = async () => {
    if (!privacy || savingPrivacy) return;
    setSavingPrivacy(true);
    try {
      const result = await settingsService.updatePrivacy(privacy);
      setPrivacy(result);
      toastSuccess('Privacy settings updated');
    } catch (error) {
      const status = normalizeApiError(error).status;
      if (status === 404 || status === 501) {
        setPrivacyStatus('missing');
      } else {
        toastError('Could not update privacy', getErrorMessage(error));
      }
    } finally {
      setSavingPrivacy(false);
    }
  };

  const saveNotifications = async () => {
    if (!notifications || savingNotifications) return;
    setSavingNotifications(true);
    try {
      const result = await settingsService.updateNotificationPreferences(notifications);
      setNotifications(result);
      toastSuccess('Notification preferences updated');
    } catch (error) {
      const status = normalizeApiError(error).status;
      if (status === 404 || status === 501) {
        setNotificationStatus('missing');
      } else {
        toastError('Could not update notifications', getErrorMessage(error));
      }
    } finally {
      setSavingNotifications(false);
    }
  };

  return (
    <div className="space-y-5">
      <SettingCard
        title="Account privacy"
        description="Decide who can see your posts and how people can interact with you."
        icon={<LockKeyhole className="h-4 w-4" />}
        footer={
          privacyStatus === 'ready' ? (
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => void savePrivacy()}
                loading={savingPrivacy}
                leftIcon={<Save className="h-3.5 w-3.5" />}
              >
                Save privacy settings
              </Button>
            </div>
          ) : undefined
        }
      >
        {privacyStatus === 'loading' ? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : privacyStatus === 'missing' ? (
          <UnavailableNotice

            onRetry={() => setPrivacyReloadKey((current) => current + 1)}
          />
        ) : privacyStatus === 'error' || !privacy ? (
          <FormAlert title="Could not load privacy settings">
            {privacyError}{' '}
            <button
              type="button"
              className="font-bold underline"
              onClick={() => setPrivacyReloadKey((current) => current + 1)}
            >
              Try again
            </button>
          </FormAlert>
        ) : (
          <div className="divide-y divide-line">
            <Switch
              checked={privacy.isPrivate}
              onChange={(checked) => updatePrivacy('isPrivate', checked)}
              label="Private account"
              description="Only approved followers can see your posts and followers. New follows become requests."
              disabled={savingPrivacy}
            />
            <Switch
              checked={privacy.showActivityStatus}
              onChange={(checked) => updatePrivacy('showActivityStatus', checked)}
              label="Show activity status"
              description="Let people see when you were recently active on SOCIALY."
              disabled={savingPrivacy}
            />
            <div className="grid gap-4 py-4 sm:grid-cols-2">
              <div>
                <label htmlFor="allow-mentions" className="field-label">
                  Who can mention you
                </label>
                <select
                  id="allow-mentions"
                  value={privacy.allowMentions}
                  onChange={(event) =>
                    updatePrivacy('allowMentions', event.target.value as PrivacyPreferences['allowMentions'])
                  }
                  disabled={savingPrivacy}
                  className="field-base h-11"
                >
                  <option value="everyone">Everyone</option>
                  <option value="followers">Followers</option>
                  <option value="nobody">Nobody</option>
                </select>
              </div>
              <div>
                <label htmlFor="allow-tags" className="field-label">
                  Who can tag you
                </label>
                <select
                  id="allow-tags"
                  value={privacy.allowTags}
                  onChange={(event) =>
                    updatePrivacy('allowTags', event.target.value as PrivacyPreferences['allowTags'])
                  }
                  disabled={savingPrivacy}
                  className="field-base h-11"
                >
                  <option value="everyone">Everyone</option>
                  <option value="followers">Followers</option>
                  <option value="nobody">Nobody</option>
                </select>
              </div>
            </div>
            <div className="flex items-start gap-2 pt-3 text-[11px] leading-relaxed text-muted">
              <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
              Existing followers keep access when you switch to private. New followers need approval.
            </div>
          </div>
        )}
      </SettingCard>

      <SettingCard
        title="Notifications"
        description="Choose which activity reaches you by email and push."
        icon={<BellRing className="h-4 w-4" />}
        footer={
          notificationStatus === 'ready' ? (
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => void saveNotifications()}
                loading={savingNotifications}
                leftIcon={<Save className="h-3.5 w-3.5" />}
              >
                Save notification settings
              </Button>
            </div>
          ) : undefined
        }
      >
        {notificationStatus === 'loading' ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : notificationStatus === 'missing' ? (
          <UnavailableNotice

            onRetry={() => setNotificationReloadKey((current) => current + 1)}
          />
        ) : notificationStatus === 'error' || !notifications ? (
          <FormAlert title="Could not load notification settings">
            {notificationError}{' '}
            <button
              type="button"
              className="font-bold underline"
              onClick={() => setNotificationReloadKey((current) => current + 1)}
            >
              Try again
            </button>
          </FormAlert>
        ) : (
          <div className="divide-y divide-line">
            <Switch
              checked={notifications.email}
              onChange={(checked) => updateNotification('email', checked)}
              label="Email notifications"
              description="Receive important activity summaries by email."
              disabled={savingNotifications}
            />
            <Switch
              checked={notifications.push}
              onChange={(checked) => updateNotification('push', checked)}
              label="Push notifications"
              description="Receive real-time alerts on supported devices."
              disabled={savingNotifications}
            />
            <Switch
              checked={notifications.likes}
              onChange={(checked) => updateNotification('likes', checked)}
              label="Likes"
              description="When someone likes one of your posts."
              disabled={savingNotifications}
            />
            <Switch
              checked={notifications.comments}
              onChange={(checked) => updateNotification('comments', checked)}
              label="Comments and replies"
              description="When someone comments on your posts or replies to you."
              disabled={savingNotifications}
            />
            <Switch
              checked={notifications.follows}
              onChange={(checked) => updateNotification('follows', checked)}
              label="New followers"
              description="When someone follows you or requests to follow."
              disabled={savingNotifications}
            />
            <Switch
              checked={notifications.mentions}
              onChange={(checked) => updateNotification('mentions', checked)}
              label="Mentions"
              description="When someone mentions your username."
              disabled={savingNotifications}
            />
            <Switch
              checked={notifications.messages}
              onChange={(checked) => updateNotification('messages', checked)}
              label="Messages"
              description="When you receive a direct message."
              disabled={savingNotifications}
            />
          </div>
        )}
      </SettingCard>
    </div>
  );
}
