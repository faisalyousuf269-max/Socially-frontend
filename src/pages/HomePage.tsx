import { useEffect, useRef, useState } from 'react';
import { Compass, RefreshCw, Sparkles, SquarePlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FeedSkeleton } from '@/components/ui/Skeletons';
import { LoadMore } from '@/components/ui/LoadMore';
import { PostCard } from '@/components/post/PostCard';
import { StoriesBar } from '@/components/stories/StoriesBar';
import { feedService } from '@/services/feed.service';
import { useAuthStore } from '@/store/auth.store';
import { useUIStore } from '@/store/ui.store';
import { useCursorQuery } from '@/hooks/useCursorQuery';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { stopActiveReelVideo } from '@/utils/reel-playback';
import { onHomeRefresh } from '@/utils/refresh-events';
import type { Post } from '@/types/post';

export default function HomePage() {
  useDocumentTitle('Home');
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const openCreateModal = useUIStore((state) => state.openCreateModal);
  const query = useCursorQuery<Post>('feed', (cursor) => feedService.getFeed(cursor));
  const feedRef = useRef<HTMLDivElement | null>(null);
  const [activeFeedIndex, setActiveFeedIndex] = useState<number | null>(null);
  const feedKey = query.items.map((item) => item.id).join('|');
  const activeIndex =
    activeFeedIndex !== null && activeFeedIndex < query.items.length ? activeFeedIndex : null;

  useEffect(() => {
    const root = feedRef.current;
    if (!root) return;

    const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-feed-index]'));
    if (cards.length === 0) {
      setActiveFeedIndex(null);
      return;
    }

    const ratios = new Map<Element, number>();
    let frame: number | null = null;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0);
        }

        if (frame !== null) return;
        frame = window.requestAnimationFrame(() => {
          frame = null;
          let bestIndex: number | null = null;
          let bestRatio = 0;
          for (const card of cards) {
            const ratio = ratios.get(card) ?? 0;
            if (ratio < 0.35) continue;
            if (ratio > bestRatio) {
              bestRatio = ratio;
              bestIndex = Number(card.dataset.feedIndex ?? -1);
            }
          }
          setActiveFeedIndex(bestIndex);
        });
      },
      { threshold: [0, 0.25, 0.35, 0.5, 0.75, 1] },
    );

    cards.forEach((card) => observer.observe(card));
    return () => {
      observer.disconnect();
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [feedKey, query.status]);

  useEffect(() => () => stopActiveReelVideo(), []);

  const refreshFeed = query.refresh;

  // Tapping Home while already on Home refreshes the feed in place and returns
  // to the top, without a full reload or losing the current scroll position
  // mid-fetch.
  useEffect(
    () =>
      onHomeRefresh(() => {
        stopActiveReelVideo();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        void refreshFeed();
      }),
    [refreshFeed],
  );

  const handleChange = (updated: Post) => {
    query.updateItem((post) => post.id === updated.id, () => updated);
  };

  return (
    <div className="mx-auto w-full max-w-[640px]">
      <PageHeader
        eyebrow="Your circle"
        title="The daily edit"
        description="A considered feed of the people, places and ideas you choose to follow."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void query.reload()}
              loading={query.status === 'loading' || query.refreshing}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={openCreateModal}
              leftIcon={<SquarePlus className="h-3.5 w-3.5" />}
            >
              Create
            </Button>
          </div>
        }
      />

      {user && (
        <button
          type="button"
          onClick={openCreateModal}
          className="surface-card group mt-6 flex w-full items-center gap-3 p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/35 hover:shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
        >
          <Avatar src={user.avatarUrl} name={user.name} size="sm" ring />
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-semibold text-ink">
              Share a moment, {user.name.split(' ')[0]}
            </span>
            <span className="mt-0.5 block truncate text-[11px] text-muted">
              A photo, a thought, or a new reel
            </span>
          </span>
          <span className="brand-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.95rem] text-[#1a140b] shadow-glow transition-transform duration-200 group-hover:scale-105">
            <SquarePlus className="h-5 w-5" strokeWidth={1.9} />
          </span>
        </button>
      )}

      {query.refreshing && (
        <div className="mt-5 h-[2px] overflow-hidden rounded-full bg-line/40" aria-hidden="true">
          <div className="h-full w-1/2 animate-pulse-soft rounded-full bg-brand" />
        </div>
      )}

      <div className="mt-6">
        <StoriesBar />
      </div>

      <div className="mt-6">
        {query.status === 'loading' ? (
          <FeedSkeleton count={2} />
        ) : query.status === 'error' ? (
          <ErrorState message={query.error ?? 'Could not load your feed.'} onRetry={() => void query.reload()} />
        ) : query.items.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="h-6 w-6" />}
            title="Your feed is ready for its first moment"
            description="Follow people you find interesting, explore public posts, or share something of your own. Your feed will build from there."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/explore')}
                  leftIcon={<Compass className="h-3.5 w-3.5" />}
                >
                  Explore posts
                </Button>
                <Button
                  size="sm"
                  onClick={openCreateModal}
                  leftIcon={<SquarePlus className="h-3.5 w-3.5" />}
                >
                  Create something
                </Button>
              </div>
            }
          />
        ) : (
          <div ref={feedRef} className="space-y-5">
            {query.items.map((post, index) => (
              <div key={post.id} data-feed-index={index}>
                <PostCard
                  post={post}
                  onChange={handleChange}
                  onDeleted={() => query.removeItem((item) => item.id === post.id)}
                  active={activeIndex === index}
                  autoPlayVideo
                  shouldLoad={
                    activeIndex === null ? index <= 1 : Math.abs(index - activeIndex) <= 1
                  }
                />
              </div>
            ))}
            <LoadMore
              hasMore={query.hasMore}
              loading={query.loadingMore}
              onLoadMore={() => void query.loadMore()}
            />
          </div>
        )}
      </div>
    </div>
  );
}
