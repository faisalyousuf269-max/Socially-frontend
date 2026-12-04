import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCheck,
  ImageIcon,
  Loader2,
  Mic,
  Phone,
  Play,
  RefreshCw,
  Send,
  Video,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { CallLogMessage } from '@/components/messages/CallLogMessage';
import { SharePostModal } from '@/components/messages/SharePostModal';
import { VoiceMessageBubble } from '@/components/messages/VoiceMessageBubble';
import { VoiceRecorder } from '@/components/messages/VoiceRecorder';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeletons';
import { messagesService } from '@/services/messages.service';
import { uploadsService } from '@/services/uploads.service';
import { realtimeService } from '@/services/realtime.service';
import { useAuthStore } from '@/store/auth.store';
import { useCallStore } from '@/store/call.store';
import { useMessagesStore } from '@/store/messages.store';
import { toastError } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import { audioExtensionForMime, normalizeAudioMimeType } from '@/utils/media';
import { cn } from '@/utils/cn';
import type { ChatMessage, ConversationSummary, SharedPostPreview } from '@/types/message';

interface ChatThreadProps {
  conversationId: string;
  conversation?: ConversationSummary;
  onBack: () => void;
  onActivity: () => void;
}

function formatMessageTime(value: string): string {
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function SharedPostCard({
  post,
  mine,
  onForward,
}: {
  post: SharedPostPreview;
  mine: boolean;
  onForward: (post: SharedPostPreview) => void;
}) {
  const media = post.media[0];
  const isReel = media?.type === 'video';
  const label = isReel ? 'reel' : 'post';

  return (
    <div
      className={cn(
        'w-[240px] overflow-hidden rounded-2xl border text-left sm:w-[260px]',
        mine ? 'border-white/25 bg-white/10' : 'border-line bg-surface',
      )}
    >
      <Link
        to={`/post/${post.id}`}
        aria-label={`Open shared ${label} by @${post.author.username}`}
        className="block transition hover:brightness-105"
      >
        <div className="relative h-40 w-full bg-black/10">
          {media?.type === 'video' ? (
            <>
              <video
                src={media.url}
                className="h-full w-full object-cover"
                muted
                playsInline
                preload="metadata"
              />
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur">
                  <Play className="ml-0.5 h-5 w-5 fill-current" />
                </span>
              </span>
            </>
          ) : media ? (
            <img src={media.url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-muted">
              <ImageIcon className="h-6 w-6" />
            </span>
          )}
          <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-semibold text-white backdrop-blur">
            {isReel ? <Video className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
            {isReel ? 'Reel' : 'Shared post'}
          </span>
        </div>
        <div className={cn('p-2.5', mine ? 'text-white' : 'text-ink')}>
          <div className="flex items-center gap-1.5">
            <Avatar src={post.author.avatarUrl} name={post.author.name} size="xs" />
            <span className="truncate text-[11px] font-bold">@{post.author.username}</span>
          </div>
          {post.caption && (
            <p className={cn('mt-1 line-clamp-2 text-[11px]', mine ? 'text-white/80' : 'text-muted')}>
              {post.caption}
            </p>
          )}
        </div>
      </Link>
      <div
        className={cn(
          'flex items-center justify-between gap-2 border-t px-2.5 py-1.5',
          mine ? 'border-white/20' : 'border-line',
        )}
      >
        <Link
          to={`/post/${post.id}`}
          className={cn(
            'text-[10px] font-semibold hover:underline',
            mine ? 'text-white/80' : 'text-ink/80',
          )}
        >
          Open {label}
        </Link>
        <button
          type="button"
          onClick={() => onForward(post)}
          className={cn(
            'text-[10px] font-bold',
            mine ? 'text-white/90 hover:text-white' : 'text-brand hover:text-brand-deep',
          )}
        >
          Forward
        </button>
      </div>
    </div>
  );
}

export function ChatThread({ conversationId, conversation, onBack, onActivity }: ChatThreadProps) {
  const authUser = useAuthStore((state) => state.user);
  const refreshUnread = useMessagesStore((state) => state.refresh);
  const callPhase = useCallStore((state) => state.phase);
  const startCall = useCallStore((state) => state.startCall);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [forwarding, setForwarding] = useState<SharedPostPreview | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const syncRead = useCallback(async () => {
    try {
      const result = await messagesService.markRead(conversationId);
      if (result.updated > 0) void refreshUnread();
    } catch {
      // Read receipts are best-effort; the thread still works.
    }
  }, [conversationId, refreshUnread]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setMessages([]);
    setNextCursor(null);
    setHasMore(false);

    messagesService
      .getMessages(conversationId)
      .then((page) => {
        if (!active) return;
        setMessages(page.items);
        setNextCursor(page.nextCursor);
        setHasMore(page.hasMore);
        void syncRead();
        onActivity();
      })
      .catch((caught) => {
        if (active) setError(getErrorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [conversationId, syncRead, onActivity]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, loading]);

  useEffect(() => {
    realtimeService.setActiveConversation(conversationId);
    return () => realtimeService.setActiveConversation(null);
  }, [conversationId]);

  useEffect(() => {
    const unsubscribe = realtimeService.subscribeToMessages((event) => {
      if (event.conversationId !== conversationId) return;
      setMessages((current) =>
        current.some((message) => message.id === event.message.id)
          ? current
          : [...current, event.message],
      );
      void syncRead();
      onActivity();
    });
    return unsubscribe;
  }, [conversationId, syncRead, onActivity]);

  useEffect(() => {
    const unsubscribe = realtimeService.subscribeToReadReceipts((event) => {
      if (event.conversationId !== conversationId) return;
      setMessages((current) =>
        current.map((message) =>
          message.isMine && message.status !== 'read' ? { ...message, status: 'read' } : message,
        ),
      );
    });
    return unsubscribe;
  }, [conversationId]);

  const deliver = async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed || sending) return;

    const temp: ChatMessage = {
      id: `temp-${Date.now()}`,
      conversationId,
      senderId: authUser?.id ?? 'me',
      isMine: true,
      kind: 'text',
      text: trimmed,
      post: null,
      audio: null,
      call: null,
      status: 'sending',
      readAt: null,
      createdAt: new Date().toISOString(),
    };

    setMessages((current) => [...current, temp]);
    setText('');
    setSending(true);
    try {
      const { message } = await messagesService.sendMessage(conversationId, { text: trimmed });
      setMessages((current) => current.map((item) => (item.id === temp.id ? message : item)));
      onActivity();
    } catch (caught) {
      setMessages((current) =>
        current.map((item) => (item.id === temp.id ? { ...item, status: 'failed' } : item)),
      );
      toastError('Message not sent', getErrorMessage(caught));
    } finally {
      setSending(false);
    }
  };

  const deliverVoice = async (blob: Blob) => {
    const mime = normalizeAudioMimeType(blob.type);
    const file = new File([blob], `voice-${Date.now()}.${audioExtensionForMime(mime)}`, {
      type: mime,
    });
    const asset = await uploadsService.uploadVoice(file);
    const { message } = await messagesService.sendMessage(conversationId, {
      audioPublicId: asset.publicId,
    });
    setMessages((current) =>
      current.some((item) => item.id === message.id) ? current : [...current, message],
    );
    onActivity();
  };

  const retry = (message: ChatMessage) => {
    setMessages((current) => current.filter((item) => item.id !== message.id));
    void deliver(message.text);
  };

  const loadOlder = async () => {
    if (!hasMore || !nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await messagesService.getMessages(conversationId, nextCursor);
      setMessages((current) => [...page.items, ...current]);
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (caught) {
      toastError('Could not load older messages', getErrorMessage(caught));
    } finally {
      setLoadingOlder(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void deliver(text);
  };

  const callsDisabled = !conversation || !['idle', 'ended'].includes(callPhase);

  return (
    <div className="flex h-full min-w-0 flex-col">
      <header className="flex items-center gap-3 border-b border-line px-3 py-3 sm:px-4">
        <span className="lg:hidden">
          <IconButton label="Back to conversations" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </IconButton>
        </span>
        {conversation ? (
          <>
            <Avatar src={conversation.user.avatarUrl} name={conversation.user.name} size="sm" />
            <div className="min-w-0 flex-1">
              <Link
                to={`/profile/${conversation.user.username}`}
                className="block truncate text-sm font-bold text-ink hover:underline"
              >
                {conversation.user.name}
              </Link>
              <p className="truncate text-[11px] text-muted">@{conversation.user.username}</p>
            </div>
            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              <IconButton
                label="Start audio call"
                onClick={() => void startCall(conversationId, 'audio')}
                disabled={callsDisabled}
                className="text-ink"
              >
                <Phone className="h-5 w-5" />
              </IconButton>
              <IconButton
                label="Start video call"
                onClick={() => void startCall(conversationId, 'video')}
                disabled={callsDisabled}
                className="text-ink"
              >
                <Video className="h-5 w-5" />
              </IconButton>
            </div>
          </>
        ) : (
          <Skeleton className="h-9 w-40 rounded-full" />
        )}
      </header>

      <div className="flex-1 overflow-y-auto bg-canvas/30 px-3 py-4 sm:px-4">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="ml-auto h-12 w-48 rounded-2xl" />
            <Skeleton className="h-10 w-40 rounded-2xl" />
            <Skeleton className="ml-auto h-16 w-56 rounded-2xl" />
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-semibold text-ink">This conversation could not load</p>
            <p className="max-w-xs text-xs text-muted">{error}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={onActivity}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Retry
            </Button>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm font-semibold text-ink">No messages yet</p>
            <p className="mt-1 max-w-xs text-xs text-muted">
              Say hello, or share a post from your feed.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {hasMore && (
              <div className="flex justify-center">
                <Button
                  variant="ghost"
                  size="sm"
                  loading={loadingOlder}
                  onClick={() => void loadOlder()}
                >
                  Load earlier messages
                </Button>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={cn('flex flex-col', message.isMine ? 'items-end' : 'items-start')}
              >
                <div className={cn('max-w-[82%] sm:max-w-[72%]', message.isMine && 'flex flex-col items-end')}>
                  {message.call ? (
                    <CallLogMessage call={message.call} mine={message.isMine} />
                  ) : message.post ? (
                    <SharedPostCard
                      post={message.post}
                      mine={message.isMine}
                      onForward={setForwarding}
                    />
                  ) : message.audio ? (
                    <VoiceMessageBubble audio={message.audio} mine={message.isMine} />
                  ) : (
                    <div
                      className={cn(
                        'whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed',
                        message.isMine
                          ? 'brand-gradient rounded-br-md text-[#1a140b]'
                          : 'rounded-bl-md border border-line bg-surface text-ink',
                      )}
                    >
                      {message.text}
                    </div>
                  )}

                  {message.post && message.text && (
                    <p className="mt-1 max-w-[240px] break-words text-[11px] text-muted">{message.text}</p>
                  )}

                  <div
                    className={cn(
                      'mt-1 flex items-center gap-1.5 text-[10px] text-muted',
                      message.isMine ? 'justify-end' : 'justify-start',
                    )}
                  >
                    <span>{formatMessageTime(message.createdAt)}</span>
                    {message.isMine && !message.call && (
                      <span
                        className={cn(
                          'inline-flex items-center gap-0.5 font-semibold',
                          message.status === 'failed' ? 'text-danger' : 'text-muted',
                        )}
                      >
                        {message.status === 'sending' && <Loader2 className="h-2.5 w-2.5 animate-spin" />}
                        {message.status === 'failed' ? (
                          <button type="button" onClick={() => retry(message)} className="hover:underline">
                            Not sent — retry
                          </button>
                        ) : (
                          <>
                            <CheckCheck className="h-3 w-3" />
                            {message.status === 'read' ? 'Read' : 'Sent'}
                          </>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="border-t border-line p-2.5 sm:p-3">
        {voiceOpen ? (
          <VoiceRecorder onCancel={() => setVoiceOpen(false)} onSend={deliverVoice} />
        ) : (
          <form onSubmit={onSubmit}>
            <div className="flex items-end gap-2">
              <input
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Write a message…"
                aria-label="Message"
                maxLength={2000}
                className="field-base h-11 min-w-0 flex-1 rounded-2xl py-0 text-sm"
              />
              <IconButton
                label="Record voice message"
                onClick={() => setVoiceOpen(true)}
                disabled={sending}
                className="shrink-0 text-ink"
              >
                <Mic className="h-5 w-5" />
              </IconButton>
              <Button
                type="submit"
                size="icon"
                loading={sending}
                disabled={!text.trim() || sending}
                aria-label="Send message"
              >
                {!sending && <Send className="h-4 w-4" />}
              </Button>
            </div>
            <p className="mt-1 px-1 text-[10px] text-muted">
              {text.length}/2000 · Messages are delivered in real time
            </p>
          </form>
        )}
      </div>

      <SharePostModal
        open={forwarding !== null}
        post={forwarding}
        onClose={() => setForwarding(null)}
        onShared={onActivity}
      />
    </div>
  );
}
