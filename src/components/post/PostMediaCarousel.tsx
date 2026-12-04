import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, Loader2, Pause, Play } from 'lucide-react';
import { cn } from '@/utils/cn';
import { usePlayerStore } from '@/store/player.store';
import { pauseReelVideo, playReelVideo, releaseReelVideo } from '@/utils/reel-playback';
import type { PostMedia } from '@/types/post';

interface PostMediaCarouselProps {
  media: PostMedia[];
  poster?: string | null;
  className?: string;
  active?: boolean;
  autoPlay?: boolean;
  shouldLoad?: boolean;
}

function PostVideo({
  src,
  label,
  poster,
  active,
  autoPlay,
  shouldLoad,
}: {
  src: string;
  label: string;
  poster?: string | null;
  active: boolean;
  autoPlay: boolean;
  shouldLoad: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const desiredPlayingRef = useRef(false);
  const requestRef = useRef(0);
  const [paused, setPaused] = useState(true);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const canControl = !autoPlay || active;
  const soundEnabled = usePlayerStore((state) => state.soundEnabled);
  const setSoundEnabled = usePlayerStore((state) => state.setSoundEnabled);

  useEffect(() => {
    if (autoPlay) return;
    const video = videoRef.current;
    if (video) video.muted = !soundEnabled;
  }, [autoPlay, soundEnabled]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!autoPlay) {
      return () => releaseReelVideo(video);
    }

    if (active && shouldLoad) {
      desiredPlayingRef.current = true;
      setLoading(true);
      const requestId = ++requestRef.current;
      void playReelVideo(video).then((started) => {
        if (requestRef.current !== requestId || !desiredPlayingRef.current) {
          pauseReelVideo(video);
          return;
        }
        if (!started) {
          desiredPlayingRef.current = false;
          setPaused(true);
          setLoading(false);
          return;
        }
        setPaused(false);
      });
    } else {
      requestRef.current += 1;
      desiredPlayingRef.current = false;
      pauseReelVideo(video);
      setPaused(true);
      setLoading(false);
    }

    return () => {
      requestRef.current += 1;
      desiredPlayingRef.current = false;
      releaseReelVideo(video);
    };
  }, [active, autoPlay, shouldLoad, src]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video || failed || !canControl) return;

    if (video.paused) {
      desiredPlayingRef.current = true;
      setLoading(true);
      const requestId = ++requestRef.current;
      void playReelVideo(video).then((started) => {
        if (requestRef.current !== requestId || !desiredPlayingRef.current) {
          pauseReelVideo(video);
          return;
        }
        if (!started) {
          desiredPlayingRef.current = false;
          setPaused(true);
        }
        setLoading(false);
      });
    } else {
      requestRef.current += 1;
      desiredPlayingRef.current = false;
      pauseReelVideo(video);
      setPaused(true);
      setLoading(false);
    }
  };

  if (!shouldLoad) {
    return poster ? (
      <img
        src={poster}
        alt={label}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="h-full w-full select-none object-cover"
      />
    ) : (
      <div className="flex h-full w-full items-center justify-center bg-[#12171d]">
        <ImageOff className="h-8 w-8 text-white/40" />
        <span className="sr-only">Video</span>
      </div>
    );
  }

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-line/30 text-muted">
        <ImageOff className="h-8 w-8" />
        <span className="text-xs font-medium">Video unavailable</span>
      </div>
    );
  }

  if (!autoPlay) {
    return (
      <video
        ref={videoRef}
        src={src}
        poster={poster ?? undefined}
        controls
        playsInline
        preload="metadata"
        muted={!soundEnabled}
        onVolumeChange={(event) => {
          const { muted } = event.currentTarget;
          if (muted === soundEnabled) setSoundEnabled(!muted);
        }}
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
        aria-label={label}
      />
    );
  }

  return (
    <div className="group/video relative h-full w-full">
      <video
        ref={videoRef}
        src={src}
        poster={poster ?? undefined}
        playsInline
        preload={active ? 'auto' : 'metadata'}
        onClick={canControl ? togglePlayback : undefined}
        onLoadedData={() => setLoading(false)}
        onPlaying={() => {
          setPaused(false);
          setLoading(false);
        }}
        onWaiting={() => setLoading(true)}
        onPause={() => setPaused(true)}
        onError={() => {
          setFailed(true);
          setLoading(false);
        }}
        className={cn('h-full w-full object-cover', canControl && 'cursor-pointer')}
        aria-label={label}
      />

      {canControl && (
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={paused ? 'Play video' : 'Pause video'}
          className={cn(
            'absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition-opacity hover:bg-black/70 focus-visible:opacity-100',
            paused ? 'opacity-100' : 'opacity-0 group-hover/media:opacity-100',
          )}
        >
          {paused ? (
            <Play className="ml-0.5 h-6 w-6 fill-current" />
          ) : (
            <Pause className="h-6 w-6 fill-current" />
          )}
        </button>
      )}

      {loading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-white/80" />
        </div>
      )}
    </div>
  );
}

export function PostMediaCarousel({
  media,
  poster,
  className,
  active: isActive = false,
  autoPlay = false,
  shouldLoad = true,
}: PostMediaCarouselProps) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const current = media[index];
  const hasMultiple = media.length > 1;

  if (!current) {
    return (
      <div className={cn('flex aspect-square w-full items-center justify-center bg-line/40', className)}>
        <ImageOff className="h-8 w-8 text-muted" />
        <span className="sr-only">This post has no media</span>
      </div>
    );
  }

  const previous = () => setIndex((currentIndex) => (currentIndex === 0 ? media.length - 1 : currentIndex - 1));
  const next = () => setIndex((currentIndex) => (currentIndex === media.length - 1 ? 0 : currentIndex + 1));

  return (
    <div
      className={cn(
        'group/media relative aspect-square w-full overflow-hidden bg-[#12171d] outline-none',
        className,
      )}
      tabIndex={hasMultiple ? 0 : -1}
      onKeyDown={(event) => {
        if (!hasMultiple) return;
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          previous();
        }
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          next();
        }
      }}
      aria-roledescription={hasMultiple ? 'carousel' : undefined}
      aria-label={hasMultiple ? `Post media, ${index + 1} of ${media.length}` : 'Post media'}
    >
      {current.type === 'video' ? (
        <PostVideo
          key={current.url}
          src={current.url}
          label={current.alt ?? 'Post video'}
          poster={poster}
          active={isActive}
          autoPlay={autoPlay}
          shouldLoad={shouldLoad}
        />
      ) : failed[index] ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-line/30 text-muted">
          <ImageOff className="h-8 w-8" />
          <span className="text-xs font-medium">Image unavailable</span>
        </div>
      ) : (
        <img
          key={current.url}
          src={current.url}
          alt={current.alt ?? 'Post image'}
          loading={shouldLoad ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onError={() => setFailed((state) => ({ ...state, [index]: true }))}
          className="h-full w-full select-none object-cover"
        />
      )}

      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={previous}
            aria-label="Previous image"
            className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur transition-opacity hover:bg-black/65 focus-visible:opacity-100 group-hover/media:opacity-100"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next image"
            className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur transition-opacity hover:bg-black/65 focus-visible:opacity-100 group-hover/media:opacity-100"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="absolute left-1/2 top-3 flex -translate-x-1/2 gap-1 rounded-full bg-black/35 px-2 py-1 backdrop-blur">
            {media.map((item, dotIndex) => (
              <button
                key={item.url}
                type="button"
                aria-label={`Go to media ${dotIndex + 1}`}
                aria-current={dotIndex === index}
                onClick={() => setIndex(dotIndex)}
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  dotIndex === index ? 'w-4 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80',
                )}
              />
            ))}
          </div>
          <span className="absolute right-3 top-3 rounded-full bg-black/45 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">
            {index + 1}/{media.length}
          </span>
        </>
      )}
    </div>
  );
}
