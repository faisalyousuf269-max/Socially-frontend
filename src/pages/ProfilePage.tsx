import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Grid3X3, Lock, RefreshCw, UserX } from 'lucide-react';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { PostGrid } from '@/components/post/PostGrid';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { GridSkeleton, ProfileSkeleton } from '@/components/ui/Skeletons';
import { Button } from '@/components/ui/Button';
import { LoadMore } from '@/components/ui/LoadMore';
import { usersService } from '@/services/users.service';
import { realtimeService } from '@/services/realtime.service';
import { useCursorQuery } from '@/hooks/useCursorQuery';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage } from '@/utils/api-error';
import type { Post } from '@/types/post';
import type { UserProfile } from '@/types/user';

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useDocumentTitle(profile ? `${profile.name} (@${profile.username})` : 'Profile');

  useEffect(() => {
    if (!username) {
      setError('No profile was specified.');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    usersService
      .getProfile(username)
      .then((result) => {
        if (active) setProfile(result);
      })
      .catch((caught) => {
        if (active) {
          setProfile(null);
          setError(getErrorMessage(caught));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [username, reloadKey]);

  const profileId = profile?.id;
  const profileUsername = profile?.username;

  useEffect(() => {
    if (!profileId) return;
    return realtimeService.subscribeToFollowUpdates((event) => {
      // Accept/reject/unfollow/remove-follower changes alter this profile's
      // access rules, so refetch immediately instead of waiting for a reload.
      if (
        event.profileUserId === profileId ||
        (event.username && event.username === profileUsername)
      ) {
        setReloadKey((current) => current + 1);
      }
    });
  }, [profileId, profileUsername]);

  const canViewPosts = Boolean(profile?.canViewContent);
  const posts = useCursorQuery<Post>(
    `profile-posts:${username ?? ''}:${canViewPosts}`,
    (cursor) => usersService.getPosts(username ?? '', cursor),
    { enabled: Boolean(username) && canViewPosts },
  );

  const retryProfile = useCallback(() => setReloadKey((current) => current + 1), []);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[760px]">
        <ProfileSkeleton />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto w-full max-w-[620px]">
        <ErrorState
          title="Profile unavailable"
          message={error ?? 'This profile could not be loaded.'}
          onRetry={retryProfile}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[760px] space-y-6">
      <ProfileHeader profile={profile} onProfileChange={setProfile} />

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-ink">
            <Grid3X3 className="h-4 w-4 text-brand" /> Posts
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void posts.reload()}
            loading={posts.status === 'loading'}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
        </div>

        {!profile.canViewContent ? (
          <EmptyState
            icon={<Lock className="h-6 w-6" />}
            title={profile.followStatus === 'requested' ? 'Follow request pending' : 'This account is private'}
            description={
              profile.followStatus === 'requested'
                ? 'Your request is waiting for approval. Their posts will appear here once you are approved.'
                : 'Follow this account to see their photos and moments. Private profiles keep their posts protected.'
            }
          />
        ) : posts.status === 'loading' ? (
          <GridSkeleton count={9} />
        ) : posts.status === 'error' ? (
          <ErrorState
            message={posts.error ?? 'Could not load posts.'}
            onRetry={() => void posts.reload()}
            compact
          />
        ) : posts.items.length === 0 ? (
          <EmptyState
            icon={<UserX className="h-6 w-6" />}
            title="No posts yet"
            description="When this profile shares a moment, it will appear here."
          />
        ) : (
          <>
            <PostGrid posts={posts.items} ariaLabel={`Posts by ${profile.username}`} />
            <LoadMore
              hasMore={posts.hasMore}
              loading={posts.loadingMore}
              onLoadMore={() => void posts.loadMore()}
            />
          </>
        )}
      </section>
    </div>
  );
}
