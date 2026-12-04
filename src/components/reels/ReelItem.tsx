import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Heart,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  Share2,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { compactNumber, timeAgo } from '@/utils/format';
import { pauseReelVideo, playReelVideo, releaseReelVideo } from '@/utils/reel-playback';
import { cn } from '@/utils/cn';
import type { Post } from '@/types/post';

interface ReelItemProps {
  post: Post;
  active: boolean;
  shouldLoad?: boolean;
  liking?: boolean;
  saving?: boolean;
  onLike: (post: Post) => void;
  onSave: (post: Post) => void;
  onComment: (post: Post) => void;
  onShare: (post: Post) => void;
  className?: string;
}

export function ReelItem({
  post,
  active,
  shouldLoad = true,
  liking = false,
  saving = false,
  onLike,
  onSave,
  onComment,
  onShare,
  className,
}: ReelItemProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const desiredPlayingRef = useRef(false);
  const requestRef = useRef(0);
  const [paused, setPaused] = useState(true);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const media = post.media.find((item) => item.type === 'video') ?? post.media[0];

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (active && shouldLoad) {
      video.currentTime = 0;
      setLoading(true);
      desiredPlayingRef.current = true;
      const requestId = ++requestRef.current;

      void playReelVideo(video).then((started) => {
        if (requestRef.current !== requestId) {
          if (!desiredPlayingRef.current) pauseReelVideo(video);
          return;
        }
        if (!desiredPlayingRef.current) {
          pauseReelVideo(video);
          return;
        }
        if (!started) {
          desiredPlayingRef.current = false;
          setLoading(false);
          setPaused(true);
          return;
        }
        setPaused(false);
      });
    } else {
      requestRef.current += 1;
      desiredPlayingRef.current = false;
      releaseReelVideo(video);
      video.currentTime = 0;
      setPaused(true);
    }

    return () => {
      requestRef.current += 1;
      desiredPlayingRef.current = false;
      releaseReelVideo(video);
    };
  }, [active, shouldLoad]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video || failed) return;

    if (desiredPlayingRef.current) {
      desiredPlayingRef.current = false;
      requestRef.current += 1;
      pauseReelVideo(video);
      setPaused(true);
      return;
    }

    desiredPlayingRef.current = true;
    const requestId = ++requestRef.current;
    void playReelVideo(video).then((started) => {
      if (requestRef.current !== requestId) {
        if (!desiredPlayingRef.current) pauseReelVideo(video);
        return;
      }
      if (!desiredPlayingRef.current) {
        pauseReelVideo(video);
        return;
      }
      if (!started) {
        desiredPlayingRef.current = false;
        setLoading(false);
        setPaused(true);
        return;
      }
      setPaused(false);
    });
  };

  return (
    <section
      aria-label={`Reel by ${post.author.name}`}
      className={cn('relative h-full w-full overflow-hidden bg-black', className)}
    >
      {media && shouldLoad && !failed ? (
        <video
          ref={videoRef}
          key={media.url}
          src={media.url}
          poster={post.cover?.url}
          playsInline
          loop
          muted={false}
          preload={active ? 'auto' : 'metadata'}
          onClick={togglePlayback}
          onPlay={() => setPaused(false)}
          onPause={() => setPaused(true)}
          onWaiting={() => setLoading(true)}
          onCanPlay={() => setLoading(false)}
          onPlaying={() => setLoading(false)}
          onError={() => {
            setFailed(true);
            setLoading(false);
          }}
          className="h-full w-full cursor-pointer object-contain"
          aria-label={media.alt ?? `Video reel by ${post.author.name}`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-white/70">
          {failed ? (
            <>
              <Play className="h-9 w-9" />
              <p className="text-sm font-semibold">This reel could not be played</p>
            </>
          ) : (
            <>
              <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
              <span className="sr-only">Loading reel</span>
            </>
          )}
        </div>
      )}

      {loading && !failed && shouldLoad && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-white/70" aria-hidden="true" />
        </div>
      )}

      {paused && active && !loading && media && !failed && (
        <button
          type="button"
          onClick={togglePlayback}
          aria-label="Play reel"
          className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/60"
        >
          <Play className="ml-0.5 h-6 w-6 fill-current" />
        </button>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-4 pb-5">
        <div className="min-w-0 flex-1 text-white">
          <Link
            to={`/profile/${post.author.username}`}
            className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full pr-2 transition-opacity hover:opacity-90"
          >
            <Avatar src={post.author.avatarUrl} name={post.author.name} size="sm" ring />
            <span className="text-[13px] font-bold">{post.author.username}</span>
            {post.author.isVerified && <span className="text-[10px] font-bold text-accent">✓</span>}
          </Link>
          {post.caption && (
            <p className="mt-2 line-clamp-3 max-w-[78%] text-[13px] leading-relaxed text-white/90 sm:max-w-[85%]">
              {post.caption}
            </p>
          )}
          {post.hashtags.length > 0 && (
            <p className="mt-1.5 line-clamp-1 max-w-[78%] text-[11px] font-semibold text-white/70 sm:max-w-[85%]">
              {post.hashtags.map((tag) => `#${tag}`).join(' ')}
            </p>
          )}
          <p className="mt-1.5 text-[11px] font-medium text-white/60">{timeAgo(post.createdAt)}</p>
        </div>

        <div className="pointer-events-auto flex flex-col items-center gap-3.5 pb-1">
          <button
            type="button"
            onClick={() => onLike(post)}
            disabled={liking}
            aria-pressed={post.isLiked}
            aria-label={post.isLiked ? 'Unlike reel' : 'Like reel'}
            className="flex flex-col items-center gap-1 text-white transition-transform active:scale-95"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 backdrop-blur">
              {liking ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Heart
                  className={cn('h-6 w-6', post.isLiked && 'fill-rose-500 text-rose-500')}
                />
              )}
            </span>
            <span className="text-[11px] font-bold drop-shadow">{compactNumber(post.likesCount)}</span>
          </button>

          <button
            type="button"
            onClick={() => onComment(post)}
            aria-label="Open comments"
            className="flex flex-col items-center gap-1 text-white transition-transform active:scale-95"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 backdrop-blur">
              <MessageCircle className="h-6 w-6" />
            </span>
            <span className="text-[11px] font-bold drop-shadow">{compactNumber(post.commentsCount)}</span>
          </button>

          <button
            type="button"
            onClick={() => onSave(post)}
            disabled={saving}
            aria-pressed={post.isSaved}
            aria-label={post.isSaved ? 'Remove reel from saved' : 'Save reel'}
            className="flex flex-col items-center gap-1 text-white transition-transform active:scale-95"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 backdrop-blur">
              {saving ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Bookmark className={cn('h-5 w-5', post.isSaved && 'fill-current')} />
              )}
            </span>
            <span className="text-[11px] font-bold drop-shadow">Save</span>
          </button>

          <button
            type="button"
            onClick={() => onShare(post)}
            aria-label="Share reel"
            className="flex flex-col items-center gap-1 text-white transition-transform active:scale-95"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 backdrop-blur">
              <Share2 className="h-6 w-6" />
            </span>
            <span className="text-[11px] font-bold drop-shadow">Share</span>
          </button>
        </div>
      </div>

      {paused && !active && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
          <Pause className="h-8 w-8 text-white/70" />
        </div>
      )}
    </section>
  );
}
