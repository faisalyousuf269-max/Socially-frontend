import { Link } from 'react-router-dom';
import { Avatar } from '@/components/ui/Avatar';
import { FollowButton } from './FollowButton';
import type { UserSummary } from '@/types/user';

interface UserRowProps {
  user: UserSummary;
  showFollow?: boolean;
  description?: string | null;
}

export function UserRow({ user, showFollow = true, description }: UserRowProps) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <Link
        to={`/profile/${user.username}`}
        className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
        aria-label={`View ${user.name}`}
      >
        <Avatar src={user.avatarUrl} name={user.name} size="md" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <Link
            to={`/profile/${user.username}`}
            className="truncate text-[13px] font-bold text-ink hover:underline"
          >
            {user.name}
          </Link>
          {user.isVerified && (
            <span className="text-[10px] font-bold text-accent" aria-label="Verified account">
              ✓
            </span>
          )}
          {user.isPrivate && <span className="text-[9px] font-semibold text-muted">Private</span>}
        </div>
        <p className="truncate text-[11px] text-muted">@{user.username}</p>
        {description && <p className="mt-0.5 truncate text-[11px] text-muted">{description}</p>}
      </div>
      {showFollow && (
        <FollowButton
          username={user.username}
          status={user.followStatus}
          isPrivate={user.isPrivate}
          size="sm"
        />
      )}
    </div>
  );
}
