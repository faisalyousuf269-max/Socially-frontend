import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  Loader2,
  MailOpen,
  MessageCircle,
  MessageCircleOff,
  Phone,
  PhoneOff,
  UserRound,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';
import { messagesService } from '@/services/messages.service';
import { toastError, toastSuccess } from '@/store/toast.store';
import { useMessagesStore } from '@/store/messages.store';
import { getErrorMessage } from '@/utils/api-error';
import { cn } from '@/utils/cn';
import type { ConversationMutePreferences, ConversationSummary } from '@/types/message';

interface ConversationActionsSheetProps {
  conversation: ConversationSummary | null;
  onClose: () => void;
  onPreferences: (conversationId: string, preferences: ConversationMutePreferences) => void;
  onMarkedUnread: () => void;
}

type BusyKey = 'messages' | 'calls' | 'all' | 'unread' | null;

function ActionRow({
  icon,
  label,
  description,
  active,
  busy,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  description?: string;
  active?: boolean;
  busy?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-60',
        active ? 'bg-brand/[0.08]' : 'hover:bg-ink/[0.04] dark:hover:bg-white/[0.045]',
      )}
    >
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border',
          active
            ? 'border-brand/30 bg-brand/[0.12] text-brand-deep dark:text-brand'
            : 'border-line/80 bg-surface/60 text-muted',
        )}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-ink">{label}</span>
        {description && (
          <span className="mt-0.5 block text-[10.5px] leading-relaxed text-muted">{description}</span>
        )}
      </span>
      {active && (
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-[#1c1509]">
          <Check className="h-3 w-3" strokeWidth={2.4} />
        </span>
      )}
    </button>
  );
}

export function ConversationActionsSheet({
  conversation,
  onClose,
  onPreferences,
  onMarkedUnread,
}: ConversationActionsSheetProps) {
  const navigate = useNavigate();
  const refreshUnread = useMessagesStore((state) => state.refresh);
  const [busy, setBusy] = useState<BusyKey>(null);
  const [preferences, setPreferences] = useState<ConversationMutePreferences>({
    muteMessages: false,
    muteCalls: false,
    muted: false,
  });

  useEffect(() => {
    if (!conversation) return;
    setPreferences(
      conversation.preferences ?? { muteMessages: false, muteCalls: false, muted: false },
    );
    setBusy(null);
  }, [conversation]);

  const save = useCallback(
    async (patch: { muteMessages?: boolean; muteCalls?: boolean }, key: BusyKey) => {
      if (!conversation || busy) return;
      setBusy(key);
      try {
        const next = await messagesService.updateConversationPreferences(conversation.id, patch);
        setPreferences(next);
        onPreferences(conversation.id, next);
        toastSuccess(
          next.muted ? 'Notifications muted' : 'Notifications restored',
          next.muted
            ? `You will not be alerted by @${conversation.user.username} for the muted channels.`
            : `Alerts from @${conversation.user.username} are back on.`,
        );
      } catch (caught) {
        toastError('Could not update this conversation', getErrorMessage(caught));
      } finally {
        setBusy(null);
      }
    },
    [busy, conversation, onPreferences],
  );

  const markUnread = useCallback(async () => {
    if (!conversation || busy) return;
    setBusy('unread');
    try {
      await messagesService.markUnread(conversation.id);
      await refreshUnread();
      onMarkedUnread();
      toastSuccess('Marked as unread', `@${conversation.user.username} is back in your unread list.`);
      onClose();
    } catch (caught) {
      toastError('Could not mark as unread', getErrorMessage(caught));
    } finally {
      setBusy(null);
    }
  }, [busy, conversation, onClose, onMarkedUnread, refreshUnread]);

  const bothMuted = preferences.muteMessages && preferences.muteCalls;

  return (
    <Modal
      open={conversation !== null}
      onClose={onClose}
      title="Conversation"
      description={
        conversation ? `Alerts and actions for @${conversation.user.username}` : undefined
      }
      size="sm"
    >
      {conversation && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-2xl border border-line/80 bg-surface/40 p-3">
            <Avatar src={conversation.user.avatarUrl} name={conversation.user.name} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-bold text-ink">{conversation.user.name}</p>
              <p className="truncate text-[11px] text-muted">@{conversation.user.username}</p>
            </div>
            {preferences.muted && (
              <span className="flex items-center gap-1 rounded-full border border-line bg-elevated px-2 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-muted">
                <BellOff className="h-3 w-3" /> Muted
              </span>
            )}
          </div>

          <div className="space-y-0.5">
            <p className="px-2.5 pb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-muted/70">
              Message alerts
            </p>
            <ActionRow
              icon={preferences.muteMessages ? <MessageCircleOff className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
              label={preferences.muteMessages ? 'Unmute messages' : 'Mute messages'}
              description={
                preferences.muteMessages
                  ? 'Message alerts are off. Messages still arrive.'
                  : 'Stop popups and push for this chat only.'
              }
              active={preferences.muteMessages}
              busy={busy === 'messages'}
              onClick={() => void save({ muteMessages: !preferences.muteMessages }, 'messages')}
            />
            <ActionRow
              icon={preferences.muteCalls ? <PhoneOff className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
              label={preferences.muteCalls ? 'Unmute calls' : 'Mute calls'}
              description={
                preferences.muteCalls
                  ? 'Incoming calls from this person stay silent.'
                  : 'Silence ringing and call alerts from this person.'
              }
              active={preferences.muteCalls}
              busy={busy === 'calls'}
              onClick={() => void save({ muteCalls: !preferences.muteCalls }, 'calls')}
            />
            <ActionRow
              icon={bothMuted ? <Bell className="h-4 w-4" /> : <BellRing className="h-4 w-4" />}
              label={bothMuted ? 'Unmute all notifications' : 'Mute all notifications'}
              description={
                bothMuted
                  ? 'Restore message and call alerts for this chat.'
                  : 'Silence both messages and calls from this person.'
              }
              active={bothMuted}
              busy={busy === 'all'}
              onClick={() =>
                void save(
                  bothMuted
                    ? { muteMessages: false, muteCalls: false }
                    : { muteMessages: true, muteCalls: true },
                  'all',
                )
              }
            />
          </div>

          <div className="h-px bg-line/70" />

          <div className="space-y-0.5">
            <ActionRow
              icon={<MailOpen className="h-4 w-4" />}
              label="Mark as unread"
              description="Keep this conversation at the top of your attention."
              busy={busy === 'unread'}
              onClick={() => void markUnread()}
            />
            <ActionRow
              icon={<UserRound className="h-4 w-4" />}
              label="View profile"
              onClick={() => {
                onClose();
                navigate(`/profile/${conversation.user.username}`);
              }}
            />
          </div>

          <p className="px-2.5 pt-1 text-[10px] leading-relaxed text-muted/80">
            Muted chats still receive messages and calls. Only alerts are silenced, and the
            preference follows your account across devices.
          </p>
        </div>
      )}
    </Modal>
  );
}
