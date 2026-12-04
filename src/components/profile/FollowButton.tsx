import { useEffect, useState } from 'react';
import { Clock3, UserCheck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { followsService, type FollowState } from '@/services/follows.service';
import { toastError } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import type { FollowStatus } from '@/types/user';
import { cn } from '@/utils/cn';

interface FollowButtonProps {
  username: string;
  status: FollowStatus;
  isPrivate?: boolean;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  onChange?: (state: FollowState) => void;
  className?: string;
}

export function FollowButton({
  username,
  status,
  isPrivate = false,
  size = 'sm',
  fullWidth = false,
  onChange,
  className,
}: FollowButtonProps) {
  const [current, setCurrent] = useState<FollowStatus>(status);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setCurrent(status);
  }, [status]);

  if (current === 'self') return null;

  const handleClick = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const result =
        current === 'following' || current === 'requested'
          ? await followsService.unfollowUser(username)
          : await followsService.followUser(username);
      setCurrent(result.followStatus);
      onChange?.(result);
    } catch (error) {
      toastError('Could not update follow', getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const label =
    current === 'following'
      ? isPrivate
        ? 'Unfollow'
        : 'Following'
      : current === 'requested'
        ? 'Requested'
        : 'Follow';

  const icon =
    current === 'following' ? (
      <UserCheck className="h-3.5 w-3.5" />
    ) : current === 'requested' ? (
      <Clock3 className="h-3.5 w-3.5" />
    ) : (
      <UserPlus className="h-3.5 w-3.5" />
    );

  return (
    <Button
      variant={current === 'following' ? 'outline' : current === 'requested' ? 'ghost' : 'primary'}
      size={size}
      loading={loading}
      fullWidth={fullWidth}
      onClick={handleClick}
      className={cn(
        current === 'following' && 'group border-line text-muted',
        current === 'requested' && 'bg-line/50 text-muted',
        className,
      )}
      leftIcon={loading ? undefined : icon}
      title={
        current === 'following'
          ? 'Unfollow'
          : current === 'requested'
            ? 'Cancel follow request'
            : isPrivate
              ? 'Request to follow'
              : 'Follow'
      }
    >
      {label}
    </Button>
  );
}
