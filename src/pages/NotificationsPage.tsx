import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AtSign,
  Bell,
  CheckCheck,
  CornerDownRight,
  Heart,
  Loader2,
  MessageCircle,
  PhoneMissed,
  UserPlus,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { ListSkeleton } from '@/components/ui/Skeletons';
import { LoadMore } from '@/components/ui/LoadMore';
import { Avatar } from '@/components/ui/Avatar';
import { notificationsService } from '@/services/notifications.service';
import { followsService } from '@/services/follows.service';
import { realtimeService } from '@/services/realtime.service';
import { useCursorQuery } from '@/hooks/useCursorQuery';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useNotificationStore } from '@/store/notification.store';
import { toastError, toastSuccess } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import { timeAgo } from '@/utils/format';
import type { NotificationType, SocialNotification } from '@/types/notification';
import { cn } from '@/utils/cn';

const notificationIcons: Record<NotificationType, typeof Heart> = {
  like: Heart,
  comment: MessageCircle,
  reply: CornerDownRight,
  follow: UserPlus,
  follow_request: UserPlus,
  mention: AtSign,
  missed_call: PhoneMissed,
};

const notificationStyles: Record<NotificationType, string> = {
  like: 'bg-brand/10 text-brand',
  comment: 'bg-accent/10 text-accent',
  reply: 'bg-accent/10 text-accent',
  follow: 'bg-success/10 text-success',
  follow_request: 'bg-brand/10 text-brand',
  mention: 'bg-brand/10 text-brand',
  missed_call: 'bg-danger/10 text-danger',
};

const notificationLabels: Record<NotificationType, string> = {
  like: 'liked your post',
  comment: 'commented on your post',
  reply: 'replied to your comment',
  follow: 'started following you',
  follow_request: 'requested to follow you',
  mention: 'mentioned you',
  missed_call: 'tried to call you',
};

function isImageUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  return !/\.(mp4|m4v|mov|webm|ogv|ogg|avi|mkv|3gp|3g2)(\?|$)/i.test(url);
}

function resolveNotificationThumbnail(post: SocialNotification['post']): string | null {
  if (!post) return null;

  const coverThumbnail = post.cover?.thumbnailUrl ?? post.coverUrl;
  const coverUrl = post.cover?.url;
  const firstImage = post.media?.find((media) => media.type !== 'video');
  const firstVideo = post.media?.find((media) => media.type === 'video');
  const candidates = [
    post.thumbnailUrl,
    coverThumbnail,
    coverUrl,
    firstImage?.thumbnailUrl,
    firstImage?.url,
    firstVideo?.thumbnailUrl,
  ];

  return candidates.find(isImageUrl) ?? null;
}

function NotificationThumbnail({ post }: { post: SocialNotification['post'] }) {
  const thumbnailUrl = resolveNotificationThumbnail(post);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    setFailedUrl(null);
  }, [thumbnailUrl]);

  if (!thumbnailUrl || failedUrl === thumbnailUrl) return null;

  return (
    <img
      src={thumbnailUrl}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailedUrl(thumbnailUrl)}
      className="h-12 w-12 shrink-0 rounded-lg object-cover"
    />
  );
}

export default function NotificationsPage() {
  useDocumentTitle('Notifications');
  const navigate = useNavigate();
  const query = useCursorQuery<SocialNotification>('notifications', (cursor) =>
    notificationsService.getNotifications(cursor),
  );
  const reloadNotifications = query.reload;
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const refreshUnread = useNotificationStore((state) => state.refresh);
  const setUnreadCount = useNotificationStore((state) => state.setUnreadCount);
  const markAllReadLocal = useNotificationStore((state) => state.markAllRead);
  const [markingAll, setMarkingAll] = useState(false);
  const [readingId, setReadingId] = useState<string | null>(null);
  const [requestActionId, setRequestActionId] = useState<string | null>(null);
  const [handledRequests, setHandledRequests] = useState<Record<string, 'accepted' | 'declined'>>({});
  const hasUnread = unreadCount > 0 || query.items.some((item) => !item.isRead);

  useEffect(() => {
    void refreshUnread();
  }, [refreshUnread]);

  useEffect(() => {
    // Keep the list in sync when a new follow request arrives or a request is
    // accepted/rejected from another device.
    const offNotification = realtimeService.subscribeToNotifications(() => {
      void reloadNotifications();
      void refreshUnread();
    });
    const offFollowUpdate = realtimeService.subscribeToFollowUpdates(() => {
      void reloadNotifications();
      void refreshUnread();
    });
    return () => {
      offNotification();
      offFollowUpdate();
    };
  }, [reloadNotifications, refreshUnread]);

  const markAllRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    try {
      await notificationsService.markAllAsRead();
      query.setItems((current) => current.map((item) => ({ ...item, isRead: true })));
      markAllReadLocal();
      toastSuccess('All notifications marked as read');
    } catch (error) {
      toastError('Could not mark notifications as read', getErrorMessage(error));
    } finally {
      setMarkingAll(false);
    }
  };

  const markOneReadLocal = (notificationId: string) => {
    query.updateItem(
      (item) => item.id === notificationId,
      (item) => ({ ...item, isRead: true }),
    );
  };

  const openNotification = async (notification: SocialNotification) => {
    if (readingId || requestActionId) return;

    if (!notification.isRead) {
      setReadingId(notification.id);
      try {
        await notificationsService.markAsRead(notification.id);
        markOneReadLocal(notification.id);
        setUnreadCount(Math.max(0, unreadCount - 1));
      } catch (error) {
        toastError('Could not mark notification as read', getErrorMessage(error));
      } finally {
        setReadingId(null);
      }
    }

    if (notification.type === 'missed_call' && notification.conversationId) {
      navigate(`/messages/${notification.conversationId}`);
    } else if (notification.post?.id) {
      navigate(`/post/${notification.post.id}`);
    } else {
      navigate(`/profile/${notification.actor.username}`);
    }
  };

  const respondToFollowRequest = async (
    notification: SocialNotification,
    action: 'accept' | 'decline',
  ) => {
    if (requestActionId) return;
    setRequestActionId(notification.id);
    try {
      if (action === 'accept') {
        await followsService.acceptRequest(notification.actor.username);
      } else {
        await followsService.declineRequest(notification.actor.username);
      }

      setHandledRequests((current) => ({
        ...current,
        [notification.id]: action === 'accept' ? 'accepted' : 'declined',
      }));
      if (!notification.isRead) {
        try {
          await notificationsService.markAsRead(notification.id);
          markOneReadLocal(notification.id);
          setUnreadCount(Math.max(0, unreadCount - 1));
        } catch {
          // Request action already completed; read sync can be refreshed later.
        }
      }
      toastSuccess(action === 'accept' ? 'Follow request accepted' : 'Follow request declined');
      void refreshUnread();
    } catch (error) {
      toastError(
        action === 'accept' ? 'Could not accept follow request' : 'Could not decline follow request',
        getErrorMessage(error),
      );
    } finally {
      setRequestActionId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader
        eyebrow="Activity"
        title="Notifications"
        description="Likes, comments, replies, mentions, missed calls, follows and follow requests — all in one place."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void markAllRead()}
            loading={markingAll}
            disabled={!hasUnread}
            leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
          >
            Mark all read
          </Button>
        }
      />

      <div className="mt-6">
        {query.status === 'loading' ? (
          <div className="surface-card p-5">
            <ListSkeleton count={6} />
          </div>
        ) : query.status === 'error' ? (
          <ErrorState
            message={query.error ?? 'Could not load notifications.'}
            onRetry={() => void query.reload()}
          />
        ) : query.items.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-6 w-6" />}
            title="No notifications yet"
            description="When people interact with your posts, follow you, or request to follow you, their activity will appear here."
          />
        ) : (
          <div className="surface-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                Recent activity
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand">
                  {unreadCount} unread
                </span>
              )}
            </div>
            <ul className="divide-y divide-line">
              {query.items.map((notification) => {
                const Icon = notificationIcons[notification.type] ?? Bell;
                const isReading = readingId === notification.id;
                const handled = handledRequests[notification.id];
                const showRequestActions =
                  notification.type === 'follow_request' &&
                  !handled &&
                  !notification.isRead &&
                  notification.actor.followStatus !== 'following';

                return (
                  <li key={notification.id}>
                    <div
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-line/25 sm:px-5',
                        !notification.isRead && 'bg-brand/[0.035]',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => void openNotification(notification)}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left"
                      >
                        <span className="relative shrink-0">
                          <Avatar
                            src={notification.actor.avatarUrl}
                            name={notification.actor.name}
                            size="md"
                          />
                          <span
                            className={cn(
                              'absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-surface',
                              notificationStyles[notification.type] ?? 'bg-line text-muted',
                            )}
                          >
                            <Icon className="h-2.5 w-2.5" />
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block break-words text-[13px] leading-relaxed text-ink/90">
                            <span className="font-bold text-ink">{notification.actor.name}</span>{' '}
                            {handled === 'accepted'
                              ? 'follow request accepted'
                              : handled === 'declined'
                                ? 'follow request declined'
                                : (notificationLabels[notification.type] ?? 'sent you a notification')}
                            {notification.commentText && (
                              <span className="text-muted">: “{notification.commentText}”</span>
                            )}
                          </span>
                          <span className="mt-1 flex items-center gap-2">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                              {timeAgo(notification.createdAt)}
                            </span>
                            {!notification.isRead && (
                              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-label="Unread" />
                            )}
                            {isReading && <Loader2 className="h-3 w-3 animate-spin text-muted" />}
                          </span>
                          {showRequestActions && (
                            <span className="mt-3 flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                loading={requestActionId === notification.id}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void respondToFollowRequest(notification, 'accept');
                                }}
                              >
                                Accept
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={requestActionId === notification.id}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void respondToFollowRequest(notification, 'decline');
                                }}
                              >
                                Decline
                              </Button>
                            </span>
                          )}
                          {handled && (
                            <span className="mt-2 block text-[11px] font-semibold text-muted">
                              {handled === 'accepted' ? 'Accepted' : 'Declined'}
                            </span>
                          )}
                        </span>
                      </button>
                      <NotificationThumbnail post={notification.post} />
                    </div>
                  </li>
                );
              })}
            </ul>
            <LoadMore
              hasMore={query.hasMore}
              loading={query.loadingMore}
              onLoadMore={() => void query.loadMore()}
            />
          </div>
        )}
      </div>
    </div>
  );
}
