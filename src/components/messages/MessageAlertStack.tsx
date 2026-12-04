import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { BellGlyph } from '@/components/ui/icons';
import { Avatar } from '@/components/ui/Avatar';
import { realtimeService } from '@/services/realtime.service';
import { settingsService } from '@/services/settings.service';
import { useAuthStore } from '@/store/auth.store';
import { onNotificationPreferencesChanged } from '@/utils/refresh-events';
import type { MessageNewEvent } from '@/types/message';

interface MessageAlert {
  id: string;
  conversationId: string;
  senderName: string;
  senderUsername: string;
  avatarUrl: string | null;
  preview: string;
}

const ALERT_LIFETIME_MS = 2000;
const MAX_VISIBLE_ALERTS = 3;
const ALERT_PREVIEW_LIMIT = 92;

function truncate(value: string, max = ALERT_PREVIEW_LIMIT): string {
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function fallbackPreview(event: MessageNewEvent): string {
  if (event.message.kind === 'post') return 'Sent you a post';
  if (event.message.kind === 'voice') return 'Sent you a voice message';
  return event.message.text || 'New message';
}

/**
 * In-app message alert. It consumes the existing `message:new` socket event —
 * there is no second notification channel — and is mounted for the whole
 * authenticated app so it works from any screen.
 */
export function MessageAlertStack() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const [alerts, setAlerts] = useState<MessageAlert[]>([]);
  const seenMessageIds = useRef(new Set<string>());
  const timers = useRef(new Map<string, number>());
  const pathnameRef = useRef(location.pathname);
  const preferences = useRef({ inApp: true, previews: true });

  pathnameRef.current = location.pathname;

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setAlerts((current) => current.filter((alert) => alert.id !== id));
  }, []);

  const loadPreferences = useCallback(async () => {
    try {
      const prefs = await settingsService.getNotificationPreferences();
      preferences.current = {
        inApp: prefs.inApp !== false,
        previews: prefs.messagePreviews !== false,
      };
    } catch {
      // Keep the permissive defaults when preferences cannot be read.
    }
  }, []);

  useEffect(() => {
    void loadPreferences();
    return onNotificationPreferencesChanged(() => void loadPreferences());
  }, [loadPreferences]);

  useEffect(() => {
    const unsubscribe = realtimeService.subscribeToMessages((event) => {
      if (!event.message || event.message.kind === 'call') return;
      if (event.message.isMine || event.senderId === user?.id) return;
      if (event.mutedMessages) return;
      if (!preferences.current.inApp) return;
      if (document.hidden) return;
      // The conversation is already open: the message is being read live.
      if (pathnameRef.current === `/messages/${event.conversationId}`) return;
      if (realtimeService.getActiveConversation() === event.conversationId) return;
      if (seenMessageIds.current.has(event.message.id)) return;

      seenMessageIds.current.add(event.message.id);
      if (seenMessageIds.current.size > 200) {
        seenMessageIds.current = new Set(Array.from(seenMessageIds.current).slice(-100));
      }

      const previewSource = event.preview?.trim() || fallbackPreview(event);
      const alert: MessageAlert = {
        id: event.message.id,
        conversationId: event.conversationId,
        senderName: event.sender?.name ?? 'New message',
        senderUsername: event.sender?.username ?? '',
        avatarUrl: event.sender?.avatarUrl ?? null,
        preview: preferences.current.previews ? truncate(previewSource) : 'New message',
      };

      setAlerts((current) => [...current, alert].slice(-MAX_VISIBLE_ALERTS));

      const timer = window.setTimeout(() => dismiss(alert.id), ALERT_LIFETIME_MS);
      timers.current.set(alert.id, timer);
    });

    const activeTimers = timers.current;
    return () => {
      unsubscribe();
      for (const timer of activeTimers.values()) window.clearTimeout(timer);
      activeTimers.clear();
    };
  }, [dismiss, user?.id]);

  const openConversation = (alert: MessageAlert) => {
    dismiss(alert.id);
    navigate(`/messages/${alert.conversationId}`);
  };

  return (
    <div
      aria-live="polite"
      aria-label="New messages"
      className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[95] flex flex-col items-center gap-2 px-3 sm:top-4 sm:px-4"
    >
      <AnimatePresence initial={false}>
        {alerts.map((alert) => (
          <motion.button
            key={alert.id}
            type="button"
            layout
            initial={{ opacity: 0, y: -18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 480, damping: 34 }}
            onClick={() => openConversation(alert)}
            className="glass-strong pointer-events-auto flex w-full max-w-[420px] items-center gap-3 rounded-2xl p-3 pr-4 text-left shadow-lift transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
          >
            <Avatar src={alert.avatarUrl} name={alert.senderName} size="sm" ring />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate text-[13px] font-bold leading-tight text-ink">
                  {alert.senderName}
                </span>
                {alert.senderUsername && (
                  <span className="truncate text-[10.5px] font-medium text-muted">
                    @{alert.senderUsername}
                  </span>
                )}
              </span>
              <span className="mt-0.5 block truncate text-[11.5px] leading-snug text-muted">
                {alert.preview}
              </span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-1.5">
              <span className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-brand/90">
                New
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand/[0.1] text-brand">
                <BellGlyph size={13} filled />
              </span>
            </span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}
