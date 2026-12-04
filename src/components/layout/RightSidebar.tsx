import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Hash, Sparkles, TrendingUp, Users } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { FollowButton } from '@/components/profile/FollowButton';
import { ListSkeleton } from '@/components/ui/Skeletons';
import { searchService } from '@/services/search.service';
import { useAuthStore } from '@/store/auth.store';
import { getErrorMessage } from '@/utils/api-error';
import { compactNumber } from '@/utils/format';
import { cn } from '@/utils/cn';
import type { Hashtag } from '@/types/discovery';
import type { UserSummary } from '@/types/user';

interface DiscoveryData {
  users: UserSummary[];
  hashtags: Hashtag[];
}

function PanelHeading({
  icon,
  children,
  action,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  action: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-line/70 px-4 py-3">
      <div className="flex items-center gap-2 text-ink">
        <span className="flex h-5 w-5 items-center justify-center text-brand/85">{icon}</span>
        <h2 className="text-[10px] font-bold uppercase tracking-[0.16em]">{children}</h2>
      </div>
      {action}
    </div>
  );
}

export function RightSidebar({ className }: { className?: string }) {
  const user = useAuthStore((state) => state.user);
  const [data, setData] = useState<DiscoveryData>({ users: [], hashtags: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.allSettled([searchService.getDiscoverUsers(5), searchService.getTrending()])
      .then(([usersResult, trendingResult]) => {
        if (!active) return;
        const users = usersResult.status === 'fulfilled' ? usersResult.value.users : [];
        const hashtags = trendingResult.status === 'fulfilled' ? trendingResult.value.hashtags : [];
        setData({ users, hashtags });

        if (usersResult.status === 'rejected' && trendingResult.status === 'rejected') {
          setError(getErrorMessage(usersResult.reason));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const retry = useCallback(() => setReloadKey((current) => current + 1), []);

  return (
    <aside className={cn('sticky top-8 h-fit w-[286px] shrink-0 space-y-4 pb-10', className)}>
      {user && (
        <div className="surface-card flex items-center gap-3 p-3.5">
          <Avatar src={user.avatarUrl} name={user.name} size="md" ring />
          <div className="min-w-0 flex-1">
            <Link
              to={`/profile/${user.username}`}
              className="block truncate text-[13.5px] font-bold leading-tight text-ink transition-colors hover:text-brand-deep dark:hover:text-brand"
            >
              {user.name}
            </Link>
            <p className="mt-0.5 truncate text-[11px] text-muted">@{user.username}</p>
          </div>
          <Link
            to={`/profile/${user.username}`}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line/70 text-muted transition-colors hover:border-brand/40 hover:text-brand"
            aria-label="Open your profile"
          >
            <ArrowUpRight className="h-[15px] w-[15px]" />
          </Link>
        </div>
      )}

      <section className="surface-card overflow-hidden">
        <PanelHeading
          icon={<Users className="h-3.5 w-3.5" />}
          action={
            <Link
              to="/search"
              className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted transition-colors hover:text-brand-deep dark:hover:text-brand"
            >
              See all
            </Link>
          }
        >
          People
        </PanelHeading>
        <div className="p-3.5">
          {loading ? (
            <ListSkeleton count={3} />
          ) : data.users.length > 0 ? (
            <ul className="space-y-3.5">
              {data.users.map((suggestion) => (
                <li key={suggestion.id} className="flex items-center gap-2.5">
                  <Link to={`/profile/${suggestion.username}`} aria-label={`View ${suggestion.name}`}>
                    <Avatar src={suggestion.avatarUrl} name={suggestion.name} size="sm" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/profile/${suggestion.username}`}
                      className="block truncate text-[12.5px] font-bold text-ink hover:underline"
                    >
                      {suggestion.name}
                    </Link>
                    <p className="truncate text-[10.5px] text-muted">@{suggestion.username}</p>
                  </div>
                  <FollowButton
                    username={suggestion.username}
                    status={suggestion.followStatus}
                    isPrivate={suggestion.isPrivate}
                    size="sm"
                  />
                </li>
              ))}
            </ul>
          ) : error ? (
            <div className="py-3 text-center">
              <p className="text-[11.5px] leading-relaxed text-muted">
                Discovery is unavailable right now.
              </p>
              <Button variant="ghost" size="sm" className="mt-2" onClick={retry}>
                Retry
              </Button>
            </div>
          ) : (
            <div className="py-4 text-center">
              <Sparkles className="mx-auto h-4 w-4 text-brand/70" />
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                New people will appear here as the community grows.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="surface-card overflow-hidden">
        <PanelHeading
          icon={<TrendingUp className="h-3.5 w-3.5" />}
          action={
            <Link
              to="/explore"
              className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted transition-colors hover:text-brand-deep dark:hover:text-brand"
            >
              Explore
            </Link>
          }
        >
          Trending
        </PanelHeading>
        <div className="p-2">
          {loading ? (
            <div className="space-y-2 p-1.5">
              <div className="skeleton h-11 rounded-xl" />
              <div className="skeleton h-11 rounded-xl" />
              <div className="skeleton h-11 rounded-xl" />
            </div>
          ) : data.hashtags.length > 0 ? (
            <ul>
              {data.hashtags.slice(0, 5).map((tag, index) => (
                <li key={tag.name}>
                  <Link
                    to={`/search?q=${encodeURIComponent(`#${tag.name}`)}`}
                    className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-brand/[0.055]"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-line/80 bg-surface/60 text-brand/80 transition-colors group-hover:border-brand/30 group-hover:text-brand">
                      <Hash className="h-3 w-3" strokeWidth={1.9} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-semibold text-ink">
                        #{tag.name}
                      </span>
                      <span className="text-[10.5px] text-muted">
                        {compactNumber(tag.postCount)} posts
                      </span>
                    </span>
                    <span className="font-display text-[13px] text-muted/40">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : error ? (
            <p className="px-3 py-5 text-center text-[11.5px] text-muted">
              Trending topics are unavailable.
            </p>
          ) : (
            <p className="px-3 py-5 text-center text-[11.5px] leading-relaxed text-muted">
              Trending topics will appear when the community starts posting.
            </p>
          )}
        </div>
      </section>

      <p className="px-2 text-[9.5px] font-medium uppercase leading-relaxed tracking-[0.13em] text-muted/60">
        A considered social space
        <br />
        Original platform · Real moments
      </p>
    </aside>
  );
}
