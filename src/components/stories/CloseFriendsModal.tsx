import { useEffect, useState } from 'react';
import { Search, UserMinus, UserPlus, Users } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ListSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';
import { storiesService } from '@/services/stories.service';
import { searchService } from '@/services/search.service';
import { toastError, toastSuccess } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import type { UserSummary } from '@/types/user';

interface CloseFriendsModalProps {
  open: boolean;
  onClose: () => void;
  onChanged?: () => void;
}

export function CloseFriendsModal({ open, onClose, onChanged }: CloseFriendsModalProps) {
  const [friends, setFriends] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserSummary[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await storiesService.getCloseFriends();
      setFriends(data.users);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void load();
    setQuery('');
    setResults([]);
  }, [open]);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults([]);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      searchService
        .getSuggestions(query.trim(), 8)
        .then((data) => {
          if (active) setResults(data.users);
        })
        .catch(() => undefined);
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  const add = async (user: UserSummary) => {
    setBusyId(user.id);
    try {
      await storiesService.addCloseFriend(user.username);
      toastSuccess('Added to close friends', `@${user.username} can now see close friends stories.`);
      setQuery('');
      setResults([]);
      await load();
      onChanged?.();
    } catch (caught) {
      toastError('Could not add close friend', getErrorMessage(caught));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (user: UserSummary) => {
    setBusyId(user.id);
    try {
      await storiesService.removeCloseFriend(user.username);
      setFriends((current) => current.filter((item) => item.id !== user.id));
      toastSuccess('Removed', `@${user.username} was removed from close friends.`);
      onChanged?.();
    } catch (caught) {
      toastError('Could not remove close friend', getErrorMessage(caught));
    } finally {
      setBusyId(null);
    }
  };

  const friendIds = new Set(friends.map((friend) => friend.id));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Close friends"
      description="Only these people can see stories shared with close friends."
      size="sm"
    >
      <div className="space-y-5">
        <div>
          <Input
            label="Find someone"
            placeholder="Search people you follow"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
          />
          {results.length > 0 && (
            <ul className="mt-3 max-h-48 space-y-1 overflow-y-auto rounded-2xl border border-line p-1.5">
              {results
                .filter((user) => !friendIds.has(user.id))
                .map((user) => (
                  <li key={user.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-line/30">
                    <Avatar src={user.avatarUrl} name={user.name} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink">{user.name}</p>
                      <p className="truncate text-[11px] text-muted">@{user.username}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={busyId === user.id}
                      onClick={() => void add(user)}
                      leftIcon={<UserPlus className="h-3.5 w-3.5" />}
                    >
                      Add
                    </Button>
                  </li>
                ))}
            </ul>
          )}
          {query.trim().length >= 2 && results.length === 0 && (
            <p className="mt-2 text-[11px] text-muted">No people found for that search.</p>
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-muted">
            Your list ({friends.length})
          </p>
          {loading ? (
            <ListSkeleton count={3} />
          ) : error ? (
            <p className="rounded-2xl border border-danger/30 bg-danger/5 p-3 text-xs text-danger">{error}</p>
          ) : friends.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No close friends yet"
              description="Add people you trust. Close friends stories stay private to this list."
            />
          ) : (
            <ul className="space-y-2">
              {friends.map((friend) => (
                <li key={friend.id} className="flex items-center gap-3 rounded-2xl border border-line px-3 py-2">
                  <Avatar src={friend.avatarUrl} name={friend.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{friend.name}</p>
                    <p className="truncate text-xs text-muted">@{friend.username}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    loading={busyId === friend.id}
                    onClick={() => void remove(friend)}
                    leftIcon={<UserMinus className="h-3.5 w-3.5" />}
                  >
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="flex items-center gap-1.5 text-[11px] text-muted">
          <Search className="h-3 w-3" /> Only people with a follow relationship can be added.
        </p>
      </div>
    </Modal>
  );
}
