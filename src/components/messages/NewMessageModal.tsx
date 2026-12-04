import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { Skeleton } from '@/components/ui/Skeletons';
import { messagesService } from '@/services/messages.service';
import { toastError } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import type { UserSummary } from '@/types/user';

interface NewMessageModalProps {
  open: boolean;
  onClose: () => void;
}

export function NewMessageModal({ open, onClose }: NewMessageModalProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setUsers([]);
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

  const start = async (user: UserSummary) => {
    if (startingId) return;
    setStartingId(user.id);
    try {
      const { conversation } = await messagesService.createConversation(user.id);
      onClose();
      navigate(`/messages/${conversation.id}`);
    } catch (caught) {
      toastError('Could not start conversation', getErrorMessage(caught));
      setStartingId(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New message"
      description="People you follow and people who follow you."
      size="sm"
    >
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or username"
            aria-label="Search people"
            className="h-11 w-full rounded-2xl border border-line bg-surface pl-9 pr-3 text-sm text-ink outline-none transition focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
          />
        </div>

        {error && <p className="text-xs text-danger">{error}</p>}

        <div className="max-h-[320px] overflow-y-auto rounded-2xl border border-line p-1.5">
          {loading ? (
            <div className="space-y-2 p-2">
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          ) : users.length === 0 ? (
            <p className="px-2 py-8 text-center text-xs text-muted">
              No eligible people found. Follow someone to start a conversation.
            </p>
          ) : (
            users.map((user) => (
              <button
                key={user.id}
                type="button"
                disabled={Boolean(startingId)}
                onClick={() => void start(user)}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-line/30 disabled:opacity-60"
              >
                <Avatar src={user.avatarUrl} name={user.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{user.name}</span>
                  <span className="block truncate text-[11px] text-muted">@{user.username}</span>
                </span>
                {startingId === user.id && <span className="text-[11px] text-brand">Opening…</span>}
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
