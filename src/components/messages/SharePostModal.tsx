import { useEffect, useState } from 'react';
import { Check, Search, Send } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeletons';
import { FormAlert } from '@/components/ui/FormAlert';
import { messagesService } from '@/services/messages.service';
import { useMessagesStore } from '@/store/messages.store';
import { toastError, toastSuccess } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import { cn } from '@/utils/cn';
import type { UserSummary } from '@/types/user';

/**
 * The bits of a post the share sheet needs. A reel is a post with video media,
 * so the same modal (and the same API call) covers posts and reels.
 */
export interface ShareTarget {
  id: string;
  author: UserSummary;
  caption: string;
  media: Array<{ url: string; type: 'image' | 'video' }>;
}

interface SharePostModalProps {
  open: boolean;
  post: ShareTarget | null;
  onClose: () => void;
  onShared?: () => void;
}

export function SharePostModal({ open, post, onClose, onShared }: SharePostModalProps) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [selected, setSelected] = useState<UserSummary[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const refreshUnread = useMessagesStore((state) => state.refresh);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelected([]);
    setMessage('');
    setError(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    const timer = window.setTimeout(() => {
      messagesService
        .getRecipients(query)
        .then((data) => {
          if (active) setUsers(data.users);
        })
        .catch((caught) => {
          if (active) setError(getErrorMessage(caught));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  if (!post) return null;

  const isReel = post.media.some((item) => item.type === 'video');
  const noun = isReel ? 'reel' : 'post';

  const toggle = (user: UserSummary) => {
    setSelected((current) =>
      current.some((item) => item.id === user.id)
        ? current.filter((item) => item.id !== user.id)
        : [...current, user],
    );
  };

  const send = async () => {
    if (selected.length === 0) {
      setError('Choose at least one person to send this to.');
      return;
    }
    setSending(true);
    setError(null);
    try {
      await messagesService.sharePost({
        postId: post.id,
        recipientIds: selected.map((user) => user.id),
        text: message.trim() || undefined,
      });
      toastSuccess(
        `${isReel ? 'Reel' : 'Post'} shared`,
        selected.length === 1 ? 'Sent to your conversation.' : `Sent to ${selected.length} conversations.`,
      );
      void refreshUnread();
      onShared?.();
      onClose();
    } catch (caught) {
      setError(getErrorMessage(caught));
      toastError(`Could not share ${noun}`, getErrorMessage(caught));
    } finally {
      setSending(false);
    }
  };

  const thumbnail = post.media[0];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isReel ? 'Share reel' : 'Share post'}
      description={
        isReel
          ? 'Send this reel to a conversation. It opens the original reel for them.'
          : 'Send this post to a conversation.'
      }
      size="md"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-canvas/40 p-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-line/40">
            {thumbnail?.type === 'video' ? (
              <video src={thumbnail.url} className="h-full w-full object-cover" muted playsInline preload="metadata" />
            ) : (
              <img src={thumbnail?.url} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-ink">@{post.author.username}</p>
            <p className="truncate text-[11px] text-muted">
              {post.caption || (isReel ? 'Shared reel' : 'Shared post')}
            </p>
            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-brand">
              {isReel ? 'Reel' : 'Post'}
            </p>
          </div>
        </div>

        {error && <FormAlert title="Cannot send yet">{error}</FormAlert>}

        <Input
          label="Message (optional)"
          placeholder={`Say something about this ${noun}`}
          value={message}
          maxLength={2000}
          onChange={(event) => setMessage(event.target.value)}
        />

        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.14em] text-muted">Send to</p>
          {selected.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {selected.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => toggle(user)}
                  className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand hover:bg-brand/20"
                  aria-label={`Remove ${user.username}`}
                >
                  @{user.username}
                  <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search people you follow"
              className="h-11 w-full rounded-2xl border border-line bg-surface pl-9 pr-3 text-sm text-ink outline-none transition focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
              aria-label="Search recipients"
            />
          </div>

          <div className="mt-2 max-h-56 overflow-y-auto rounded-2xl border border-line p-1.5">
            {loading ? (
              <div className="space-y-2 p-2">
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            ) : users.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-muted">
                No eligible people found. You can message people you follow or who follow you.
              </p>
            ) : (
              users.map((user) => {
                const active = selected.some((item) => item.id === user.id);
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => toggle(user)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition',
                      active ? 'bg-brand/10' : 'hover:bg-line/30',
                    )}
                  >
                    <Avatar src={user.avatarUrl} name={user.name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-ink">{user.name}</span>
                      <span className="block truncate text-[11px] text-muted">@{user.username}</span>
                    </span>
                    <span
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-full border',
                        active ? 'brand-gradient border-transparent text-[#1a140b]' : 'border-line text-transparent',
                      )}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
          <p className="text-[11px] text-muted">
            {selected.length} selected
          </p>
          <Button
            size="sm"
            loading={sending}
            disabled={sending || selected.length === 0}
            onClick={() => void send()}
            leftIcon={<Send className="h-3.5 w-3.5" />}
          >
            Send
          </Button>
        </div>
      </div>
    </Modal>
  );
}
