import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BellOff, MessageCircle, MoreHorizontal, Plus, Search } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeletons';
import { ChatThread } from '@/components/messages/ChatThread';
import { NewMessageModal } from '@/components/messages/NewMessageModal';
import { ConversationActionsSheet } from '@/components/messages/ConversationActionsSheet';
import { messagesService } from '@/services/messages.service';
import { realtimeService } from '@/services/realtime.service';
import { useAuthStore } from '@/store/auth.store';
import { useMessagesStore } from '@/store/messages.store';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage } from '@/utils/api-error';
import { timeAgo } from '@/utils/format';
import { cn } from '@/utils/cn';
import type {
  ConversationMutePreferences,
  ConversationSummary,
} from '@/types/message';

const LONG_PRESS_MS = 480;

interface ConversationRowProps {
  conversation: ConversationSummary;
  active: boolean;
  authUserId?: string;
  onOpenActions: (conversation: ConversationSummary) => void;
}

function ConversationRow({
  conversation,
  active,
  authUserId,
  onOpenActions,
}: ConversationRowProps) {
  const timer = useRef<number | null>(null);
  const pressed = useRef(false);
  const [holding, setHolding] = useState(false);

  const cancel = useCallback(() => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    setHolding(false);
  }, []);

  useEffect(() => cancel, [cancel]);

  const start = () => {
    cancel();
    pressed.current = false;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      pressed.current = true;
      setHolding(false);
      if (navigator.vibrate) navigator.vibrate(10);
      onOpenActions(conversation);
    }, LONG_PRESS_MS);
  };

  const handleClick = (event: React.MouseEvent) => {
    if (pressed.current) {
      event.preventDefault();
      pressed.current = false;
      return;
    }
    cancel();
  };

  const muted = conversation.preferences?.muted;
  const preview = conversation.lastMessage?.kind === 'post'
    ? conversation.lastMessage.text || 'Shared a post'
    : conversation.lastMessage?.kind === 'voice'
      ? 'Voice message'
      : conversation.lastMessage?.text || 'Start the conversation';

  return (
    <div className="group/row relative">
      <Link
        to={`/messages/${conversation.id}`}
        aria-label={`Open conversation with ${conversation.user.name}`}
        onClick={handleClick}
        onPointerDown={start}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(event) => {
          event.preventDefault();
          cancel();
          onOpenActions(conversation);
        }}
        className={cn(
          'flex select-none items-center gap-3 rounded-xl px-2 py-2.5 transition-colors [-webkit-touch-callout:none]',
          active ? 'bg-brand/[0.09]' : 'hover:bg-ink/[0.035] dark:hover:bg-white/[0.04]',
          holding && 'scale-[0.995] bg-brand/[0.06]',
        )}
      >
        <span className="relative shrink-0">
          <Avatar src={conversation.user.avatarUrl} name={conversation.user.name} size="sm" />
          {muted && (
            <span className="absolute -bottom-0.5 -right-0.5 flex h-[15px] w-[15px] items-center justify-center rounded-full border border-elevated bg-elevated text-muted shadow-soft">
              <BellOff className="h-[9px] w-[9px]" />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-[13px] font-bold text-ink">
                {conversation.user.username}
              </span>
              {muted && (
                <span className="shrink-0 text-[8.5px] font-bold uppercase tracking-[0.1em] text-muted/80">
                  Muted
                </span>
              )}
            </span>
            <span className="shrink-0 text-[10px] text-muted">
              {timeAgo(conversation.updatedAt)}
            </span>
          </span>
          <span className="mt-0.5 flex items-center justify-between gap-2">
            <span
              className={cn(
                'truncate text-[11px]',
                conversation.unreadCount > 0 ? 'font-semibold text-ink' : 'text-muted',
              )}
            >
              {conversation.lastMessage?.senderId === authUserId ? 'You: ' : ''}
              {preview}
            </span>
            {conversation.unreadCount > 0 && (
              <span className="flex h-[17px] min-w-[17px] shrink-0 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-[#1c1509]">
                {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
              </span>
            )}
          </span>
        </span>
      </Link>
      <button
        type="button"
        aria-label={`Conversation options for ${conversation.user.name}`}
        onClick={() => onOpenActions(conversation)}
        className="absolute right-1.5 top-1.5 hidden h-7 w-7 items-center justify-center rounded-full bg-elevated/90 text-muted shadow-soft ring-1 ring-line/70 transition-colors hover:text-ink group-hover/row:flex focus-visible:flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        <MoreHorizontal className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export default function MessagesPage() {
  useDocumentTitle('Messages');
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();
  const authUser = useAuthStore((state) => state.user);
  const refreshUnread = useMessagesStore((state) => state.refresh);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newMessageOpen, setNewMessageOpen] = useState(false);
  const [actionsTarget, setActionsTarget] = useState<ConversationSummary | null>(null);
  const searchRef = useRef(search);
  searchRef.current = search;

  const loadConversations = useCallback(async (term: string, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await messagesService.getConversations(term);
      setConversations(data.conversations);
      setError(null);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadConversations(search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, loadConversations]);

  useEffect(() => {
    void refreshUnread();
  }, [refreshUnread]);

  useEffect(() => {
    // The global listener in AppLayout owns the unread badge; this only refreshes the list.
    return realtimeService.subscribeToMessages(() => {
      void loadConversations(searchRef.current, true);
    });
  }, [loadConversations]);

  const handleActivity = useCallback(() => {
    void loadConversations(searchRef.current, true);
  }, [loadConversations]);

  const handlePreferences = useCallback(
    (id: string, preferences: ConversationMutePreferences) => {
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === id ? { ...conversation, preferences } : conversation,
        ),
      );
      setActionsTarget((current) =>
        current && current.id === id ? { ...current, preferences } : current,
      );
    },
    [],
  );

  const activeConversation = conversations.find(
    (conversation) => conversation.id === conversationId,
  );

  return (
    <div className="messages-viewport mx-auto flex w-full max-w-[1080px] flex-col lg:h-[calc(100vh-5.5rem)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow mb-1.5 text-[9px]">Inbox</p>
          <h1 className="font-display text-[30px] leading-none text-ink">Messages</h1>
        </div>
        <Button
          size="sm"
          onClick={() => setNewMessageOpen(true)}
          leftIcon={<Plus className="h-3.5 w-3.5" />}
        >
          New message
        </Button>
      </div>

      <div className="surface-card grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[320px_1fr]">
        <aside
          className={cn(
            'flex min-h-0 flex-col lg:border-r lg:border-line',
            conversationId ? 'hidden lg:flex' : 'flex',
          )}
          aria-label="Conversations"
        >
          <div className="border-b border-line/80 p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search conversations"
                aria-label="Search conversations"
                className="field-base h-10 rounded-xl py-0 pl-9 pr-3 text-sm"
              />
            </div>
          </div>

          <p className="px-3.5 pb-1 pt-2.5 text-[9px] font-bold uppercase tracking-[0.16em] text-muted/60">
            Chats · long-press for options
          </p>

          <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
            {loading ? (
              <div className="space-y-2 p-1">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-3 p-2">
                    <Skeleton className="h-11 w-11 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-32" />
                      <Skeleton className="h-2.5 w-44" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="p-4 text-center">
                <p className="text-xs text-danger">{error}</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-2"
                  onClick={() => void loadConversations(search)}
                >
                  Retry
                </Button>
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-4 text-center">
                <p className="text-xs font-semibold text-ink">No conversations yet</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  Start a conversation with someone you follow.
                </p>
              </div>
            ) : (
              conversations.map((conversation) => (
                <ConversationRow
                  key={conversation.id}
                  conversation={conversation}
                  active={conversation.id === conversationId}
                  authUserId={authUser?.id}
                  onOpenActions={setActionsTarget}
                />
              ))
            )}
          </div>
        </aside>

        <section
          className={cn(
            'min-h-0 min-w-0',
            conversationId ? 'flex flex-col' : 'hidden lg:flex lg:flex-col',
          )}
        >
          {conversationId ? (
            <ChatThread
              key={conversationId}
              conversationId={conversationId}
              conversation={activeConversation}
              onBack={() => navigate('/messages')}
              onActivity={handleActivity}
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6">
              <EmptyState
                icon={<MessageCircle className="h-6 w-6" />}
                title="Your messages"
                description="Choose a conversation or start a new one with someone you follow. Long-press a chat for muted alerts and more."
                action={
                  <Button size="sm" onClick={() => setNewMessageOpen(true)}>
                    Start a conversation
                  </Button>
                }
              />
            </div>
          )}
        </section>
      </div>

      <NewMessageModal open={newMessageOpen} onClose={() => setNewMessageOpen(false)} />
      <ConversationActionsSheet
        conversation={actionsTarget}
        onClose={() => setActionsTarget(null)}
        onPreferences={handlePreferences}
        onMarkedUnread={() => {
          void loadConversations(searchRef.current, true);
          void refreshUnread();
        }}
      />
    </div>
  );
}
