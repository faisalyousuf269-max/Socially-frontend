import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play } from 'lucide-react';
import { formatDuration } from '@/utils/format';
import { cloudinaryAudioPlaybackUrl } from '@/utils/media';
import { claimAudioPlayback, releaseAudioPlayback } from '@/utils/audioPlayback';
import { cn } from '@/utils/cn';
import type { VoiceMessageAsset } from '@/types/message';

interface VoiceMessageBubbleProps {
  audio: VoiceMessageAsset;
  mine: boolean;
}

export function VoiceMessageBubble({ audio, mine }: VoiceMessageBubbleProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const fallbackTried = useRef(false);
  // The API sends a Cloudinary MP3 derivative so WebM/Opus recordings also play
  // on iPhone Safari; older messages only have the original source URL.
  const playbackSource = audio.playbackUrl || cloudinaryAudioPlaybackUrl(audio.url);
  const [source, setSource] = useState(playbackSource);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(audio.duration || 0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = audioRef.current;
    fallbackTried.current = false;
    setSource(playbackSource);
    setPlaying(false);
    setLoading(false);
    setCurrent(0);
    setDuration(audio.duration || 0);
    setFailed(false);
    return () => {
      if (!element) return;
      element.pause();
      releaseAudioPlayback(element);
    };
  }, [audio.url, audio.duration, playbackSource]);

  const togglePlayback = async () => {
    const element = audioRef.current;
    if (!element) return;

    if (!element.paused) {
      element.pause();
      return;
    }

    if (failed) {
      setFailed(false);
      fallbackTried.current = false;
      element.load();
    }
    claimAudioPlayback(element);
    setLoading(true);
    try {
      await element.play();
    } catch {
      releaseAudioPlayback(element);
      setLoading(false);
      setFailed(true);
    }
  };

  const handlePlaybackError = () => {
    setLoading(false);
    // Fall back to the original Cloudinary asset if the MP3 derivative fails.
    if (!fallbackTried.current && source !== audio.url) {
      fallbackTried.current = true;
      setSource(audio.url);
      return;
    }
    setFailed(true);
  };

  const progress = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;
  const total = Number.isFinite(duration) && duration > 0 ? duration : audio.duration;

  return (
    <div
      className={cn(
        'w-[min(17rem,calc(100vw-7rem))] rounded-2xl px-3 py-2.5 sm:w-72',
        mine
          ? 'brand-gradient rounded-br-md text-[#1a140b]'
          : 'rounded-bl-md border border-line bg-surface text-ink',
      )}
    >
      <audio
        ref={audioRef}
        src={source}
        preload="metadata"
        playsInline
        onCanPlay={() => setLoading(false)}
        onWaiting={() => setLoading(true)}
        onPlaying={() => {
          setLoading(false);
          setPlaying(true);
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setLoading(false);
          setCurrent(0);
        }}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const value = event.currentTarget.duration;
          if (Number.isFinite(value) && value > 0) setDuration(value);
          setLoading(false);
        }}
        onError={handlePlaybackError}
        className="hidden"
      />

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => void togglePlayback()}
          aria-label={playing ? 'Pause voice message' : 'Play voice message'}
          aria-busy={loading}
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-4',
            mine
              ? 'bg-[#1a140b]/10 text-[#1a140b] hover:bg-[#1a140b]/15 focus-visible:ring-[#1a140b]/20'
              : 'bg-brand/10 text-brand hover:bg-brand/15 focus-visible:ring-brand/20',
          )}
        >
          {loading && !playing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : playing ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="relative h-5">
            <div
              className={cn(
                'absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full',
                mine ? 'bg-[#1a140b]/20' : 'bg-line',
              )}
            >
              <div
                className={cn('h-full rounded-full', mine ? 'bg-[#1a140b]' : 'bg-brand')}
                style={{ width: `${progress}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(total, 0.1)}
              step={0.1}
              value={Math.min(current, total || 0.1)}
              onChange={(event) => {
                const next = Number(event.target.value);
                setCurrent(next);
                if (audioRef.current) audioRef.current.currentTime = next;
              }}
              aria-label="Voice message progress"
              className={cn(
                'absolute inset-0 h-full w-full cursor-pointer opacity-0',
                mine ? 'accent-[#1a140b]' : 'accent-brand',
              )}
            />
          </div>
          <div
            className={cn(
              'mt-0.5 flex items-center justify-between gap-2 text-[10px] font-medium',
              mine ? 'text-[#1a140b]/65' : 'text-muted',
            )}
          >
            <span>{formatDuration(current)}</span>
            <span>{formatDuration(total)}</span>
          </div>
        </div>
      </div>

      {failed && (
        <p className={cn('mt-1 text-[10px]', mine ? 'text-white/90' : 'text-danger')}>
          This voice message could not play. Try again.
        </p>
      )}
    </div>
  );
}
