import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Tabs } from '@/components/ui/Tabs';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { ListSkeleton } from '@/components/ui/Skeletons';
import { LoadMore } from '@/components/ui/LoadMore';
import { UserRow } from './UserRow';
import { usersService } from '@/services/users.service';
import { useCursorQuery } from '@/hooks/useCursorQuery';
import type { UserSummary } from '@/types/user';

interface FollowListModalProps {
  open: boolean;
  onClose: () => void;
  username: string;
  initialTab?: 'followers' | 'following';
}

export function FollowListModal({ open, onClose, username, initialTab = 'followers' }: FollowListModalProps) {
  const [tab, setTab] = useState<'followers' | 'following'>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const query = useCursorQuery<UserSummary>(
    `follow-list:${username}:${tab}:${open}`,
    (cursor) =>
      tab === 'followers'
        ? usersService.getFollowers(username, cursor)
        : usersService.getFollowing(username, cursor),
    { enabled: open },
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tab === 'followers' ? 'Followers' : 'Following'}
      description={`People connected to @${username}`}
      size="sm"
    >
      <Tabs
        ariaLabel="Follow list"
        value={tab}
        onChange={(value) => setTab(value)}
        items={[
          { value: 'followers', label: 'Followers' },
          { value: 'following', label: 'Following' },
        ]}
      />

      <div className="mt-4 max-h-[52vh] overflow-y-auto pr-1 scrollbar-thin">
        {query.status === 'loading' ? (
          <ListSkeleton count={4} />
        ) : query.status === 'error' ? (
          <ErrorState
            message={query.error ?? 'Could not load this list.'}
            onRetry={() => void query.reload()}
            compact
          />
        ) : query.items.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title={tab === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
            description={
              tab === 'followers'
                ? 'When people follow this account, they will appear here.'
                : 'Accounts followed by this profile will appear here.'
            }
            className="border-0 bg-transparent py-8"
          />
        ) : (
          <div className="divide-y divide-line">
            {query.items.map((person) => (
              <UserRow key={person.id} user={person} />
            ))}
            <LoadMore
              hasMore={query.hasMore}
              loading={query.loadingMore}
              onLoadMore={() => void query.loadMore()}
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
