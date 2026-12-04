import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronDown, ChevronUp, Clapperboard, Loader2 } from 'lucide-react';
import { ReelItem } from '@/components/reels/ReelItem';
import { SharePostModal } from '@/components/messages/SharePostModal';
import { CommentSection } from '@/components/post/CommentSection';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Button } from '@/components/ui/Button';
import { reelsService } from '@/services/reels.service';
import { likesService } from '@/services/likes.service';
import { savedService } from '@/services/saved.service';
import { useCursorQuery } from '@/hooks/useCursorQuery';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { toastError } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import { stopActiveReelVideo } from '@/utils/reel-playback';
import { onReelsRefresh } from '@/utils/refresh-events';
import { cn } from '@/utils/cn';
import type { Post } from '@/types/post';

export default function ReelsPage() {
  const navigate = useNavigate();
  const { postId } = useParams<{ postId?: string }>();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const desktopRef = useRef<HTMLDivElement | null>(null);
  const seededReelId = useRef<string | null>(null);
  // Reels already shown in this session; a nav refresh asks for new material
  // first instead of replaying the same clips.
  const seenReelIds = useRef<Set<string>>(new Set());
  const refreshToken = useRef('');
  const itemsRef = useRef<Post[]>([]);
  const refreshingRef = useRef(false);

  // Explore links target /reels/:postId. The original reel is fetched through
  // the same serializer as the feed and seeded at the top of the real viewer,
  // so a shared link never creates a duplicate or a separate player.
  const fetchReelsPage = useCallback(
    async (cursor: string | null) => {
      const page = await reelsService.getReels(cursor, 8, {
        refresh: refreshToken.current || undefined,
        exclude: cursor ? undefined : Array.from(seenReelIds.current),
      });
      if (cursor || !postId || seededReelId.current === postId) return page;

      seededReelId.current = postId;
      const reel = await reelsService.getReel(postId);
      return {
        ...page,
        items: [reel, ...page.items.filter((item) => item.id !== reel.id)],
      };
    },
    [postId],
  );

  const { items, status, error, reload, refresh, refreshing, loadMore, hasMore, loadingMore, setItems } =
    useCursorQuery<Post>(`reels:${postId ?? ''}`, fetchReelsPage);
  itemsRef.current = items;
  refreshingRef.current = refreshing;

  const [activeIndex, setActiveIndex] = useState(0);
  const [likingId, setLikingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [commentPost, setCommentPost] = useState<Post | null>(null);
  const [sharePost, setSharePost] = useState<Post | null>(null);

  const activeIndexRef = useRef(activeIndex);
  const itemsLengthRef = useRef(items.length);
  activeIndexRef.current = activeIndex;
  itemsLengthRef.current = items.length;

  const activeReel = items[Math.min(activeIndex, Math.max(items.length - 1, 0))];

  /**
   * Reels tab refresh: stop the current video, rewind the viewer, and ask the
   * discovery ranking for a fresh, differently ordered batch. Current ids are
   * sent as exclusions so the new batch leads with unseen reels.
   */
  const refreshReels = useCallback(() => {
    if (refreshingRef.current) return;
    stopActiveReelVideo();
    const seen = new Set(seenReelIds.current);
    for (const item of itemsRef.current) seen.add(item.id);
    seenReelIds.current = new Set(Array.from(seen).slice(-40));
    refreshToken.current = String(Date.now());
    setActiveIndex(0);
    scrollRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
    void refresh();
  }, [refresh]);

  useEffect(() => onReelsRefresh(refreshReels), [refreshReels]);

  const moveDesktopReel = useCallback((direction: number) => {
    const maxIndex = Math.max(itemsLengthRef.current - 1, 0);
    const current = activeIndexRef.current;
    const next = Math.min(Math.max(current + direction, 0), maxIndex);
    if (next === current) return;
    stopActiveReelVideo();
    activeIndexRef.current = next;
    setActiveIndex(next);
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [postId]);

  useEffect(() => {
    if (items.length > 0 && activeIndex > items.length - 1) {
      setActiveIndex(items.length - 1);
    }
  }, [items.length, activeIndex]);

  useEffect(() => {
    if (!isDesktop) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        moveDesktopReel(1);
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        moveDesktopReel(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDesktop, moveDesktopReel]);

  useEffect(() => {
    if (!isDesktop || items.length === 0) return;
    const node = desktopRef.current;
    if (!node) return;

    let accumulated = 0;
    let lockedUntil = 0;
    let resetTimer: number | undefined;

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || event.deltaY === 0) return;
      if (
        event.target instanceof Element &&
        event.target.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return;
      }
      event.preventDefault();

      const now = Date.now();
      if (now < lockedUntil) return;

      const delta =
        event.deltaMode === 1
          ? event.deltaY * 16
          : event.deltaMode === 2
            ? event.deltaY * node.clientHeight
            : event.deltaY;
      accumulated += delta;

      if (Math.abs(accumulated) < 40) {
        if (resetTimer) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          accumulated = 0;
        }, 180);
        return;
      }

      const direction = accumulated > 0 ? 1 : -1;
      accumulated = 0;
      lockedUntil = now + 350;
      moveDesktopReel(direction);
    };

    node.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      node.removeEventListener('wheel', onWheel);
      if (resetTimer) window.clearTimeout(resetTimer);
    };
  }, [isDesktop, items.length, moveDesktopReel]);

  useEffect(() => {
    if (!isDesktop) return;

    let lastScrollTop = window.scrollY;
    let lockedUntil = 0;

    const onScroll = () => {
      const current = window.scrollY;
      const delta = current - lastScrollTop;
      if (Math.abs(delta) < 48) return;
      lastScrollTop = current;

      const now = Date.now();
      if (now < lockedUntil) return;
      lockedUntil = now + 350;
      moveDesktopReel(delta > 0 ? 1 : -1);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isDesktop, moveDesktopReel]);

  useEffect(() => {
    if (isDesktop || items.length === 0) return;
    const root = scrollRef.current;
    if (!root) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-reel-index]'));
    if (cards.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let nextIndex: number | null = null;
        let bestRatio = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.6) continue;
          if (entry.intersectionRatio > bestRatio) {
            bestRatio = entry.intersectionRatio;
            nextIndex = Number((entry.target as HTMLElement).dataset.reelIndex ?? 0);
          }
        }
        if (nextIndex !== null) setActiveIndex(nextIndex);
      },
      { root, threshold: [0.6] },
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [isDesktop, items]);

  useEffect(() => {
    if (!hasMore || items.length === 0) return;
    if (activeIndex >= items.length - 2) void loadMore();
  }, [activeIndex, items.length, hasMore, loadMore]);

  const toggleLike = async (post: Post) => {
    if (likingId) return;
    setLikingId(post.id);
    try {
      const result = post.isLiked
        ? await likesService.unlikePost(post.id)
        : await likesService.likePost(post.id);
      setItems((current) =>
        current.map((item) =>
          item.id === post.id
            ? { ...item, isLiked: result.isLiked, likesCount: result.likesCount }
            : item,
        ),
      );
    } catch (caught) {
      toastError('Could not update like', getErrorMessage(caught));
    } finally {
      setLikingId(null);
    }
  };

  const toggleSave = async (post: Post) => {
    if (savingId) return;
    setSavingId(post.id);
    try {
      const result = post.isSaved
        ? await savedService.unsavePost(post.id)
        : await savedService.savePost(post.id);
      setItems((current) =>
        current.map((item) => (item.id === post.id ? { ...item, isSaved: result.isSaved } : item)),
      );
    } catch (caught) {
      toastError('Could not update saved reel', getErrorMessage(caught));
    } finally {
      setSavingId(null);
    }
  };

  // Sharing sends the reel as a message reference through SOCIALY DMs, so the
  // recipient gets the real reel card instead of a bare external link.
  const shareReel = (post: Post) => setSharePost(post);

  const handleCommentAdded = () => {
    if (!commentPost) return;
    const postId = commentPost.id;
    setItems((current) =>
      current.map((item) =>
        item.id === postId ? { ...item, commentsCount: item.commentsCount + 1 } : item,
      ),
    );
    setCommentPost((current) =>
      current ? { ...current, commentsCount: current.commentsCount + 1 } : current,
    );
  };

  const handleCommentRemoved = () => {
    if (!commentPost) return;
    const postId = commentPost.id;
    setItems((current) =>
      current.map((item) =>
        item.id === postId
          ? { ...item, commentsCount: Math.max(0, item.commentsCount - 1) }
          : item,
      ),
    );
    setCommentPost((current) =>
      current ? { ...current, commentsCount: Math.max(0, current.commentsCount - 1) } : current,
    );
  };

  if (status === 'loading' && items.length === 0) {
    return (
      <div className="mobile-feed-viewport -mx-4 -mt-4 flex items-center justify-center bg-black sm:-mx-5 lg:mx-0 lg:-mt-8 lg:h-[calc(100dvh-5rem)] lg:rounded-3xl">
        <Loader2 className="h-7 w-7 animate-spin text-white/70" aria-hidden="true" />
        <span className="sr-only">Loading reels</span>
      </div>
    );
  }

  if (status === 'error' && items.length === 0) {
    return (
      <div className="py-10">
        <ErrorState
          title="Could not load reels"
          message={error ?? 'The reels feed is unavailable right now.'}
          onRetry={() => void reload()}
        />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-10">
        <EmptyState
          icon={<Clapperboard className="h-6 w-6" />}
          title="No reels yet"
          description="Video posts appear here. Share your first reel to start the feed."
          action={<Button onClick={() => navigate('/create/reel')}>Create a reel</Button>}
        />
      </div>
    );
  }

  return (
    <>
      {/* Mobile & tablet: immersive vertical snap feed */}
      <div
        ref={scrollRef}
        className="mobile-feed-viewport -mx-4 -mt-4 snap-y snap-mandatory overflow-y-auto overscroll-y-contain bg-black sm:-mx-5 lg:hidden"
      >
        {!isDesktop && items.map((post, index) => (
          <div
            key={post.id}
            data-reel-index={index}
            className="h-full w-full snap-start snap-always"
          >
            <ReelItem
              post={post}
              active={index === activeIndex}
              shouldLoad={index <= activeIndex + 1}
              liking={likingId === post.id}
              saving={savingId === post.id}
              onLike={toggleLike}
              onSave={toggleSave}
              onComment={setCommentPost}
              onShare={shareReel}
            />
          </div>
        ))}
        {loadingMore && (
          <div className="flex h-14 items-center justify-center bg-black">
            <Loader2 className="h-5 w-5 animate-spin text-white/60" aria-hidden="true" />
            <span className="sr-only">Loading more reels</span>
          </div>
        )}
      </div>

      {/* Desktop: single centered reel with up/down navigation */}
      <div
        ref={desktopRef}
        className="hidden h-[calc(100dvh-5rem)] items-center justify-center gap-5 lg:flex"
      >
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => moveDesktopReel(-1)}
            disabled={activeIndex === 0}
            aria-label="Previous reel"
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-soft transition hover:bg-line/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20',
              activeIndex === 0 && 'cursor-not-allowed opacity-40',
            )}
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => moveDesktopReel(1)}
            disabled={activeIndex >= items.length - 1}
            aria-label="Next reel"
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-soft transition hover:bg-line/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20',
              activeIndex >= items.length - 1 && 'cursor-not-allowed opacity-40',
            )}
          >
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>

        <div className="relative h-full w-full max-w-[400px] overflow-hidden rounded-3xl bg-black shadow-lift">
          {isDesktop && activeReel && (
            <ReelItem
              key={activeReel.id}
              post={activeReel}
              active
              shouldLoad
              liking={likingId === activeReel.id}
              saving={savingId === activeReel.id}
              onLike={toggleLike}
              onSave={toggleSave}
              onComment={setCommentPost}
              onShare={shareReel}
            />
          )}
        </div>

        <p className="sr-only" aria-live="polite">
          Reel {activeIndex + 1} of {items.length}
        </p>
      </div>

      <Modal
        open={commentPost !== null}
        onClose={() => setCommentPost(null)}
        title="Comments"
        description={commentPost ? `Reel by @${commentPost.author.username}` : undefined}
        size="md"
      >
        {commentPost && (
          <CommentSection
            postId={commentPost.id}
            onCommentAdded={handleCommentAdded}
            onCommentRemoved={handleCommentRemoved}
            onClose={() => setCommentPost(null)}
          />
        )}
      </Modal>

      <SharePostModal
        open={sharePost !== null}
        post={sharePost}
        onClose={() => setSharePost(null)}
      />
    </>
  );
}
