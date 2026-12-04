import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Pause,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { storiesService } from '@/services/stories.service';
import { toastError, toastSuccess } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import { timeAgo } from '@/utils/format';
import type { Story, StoryGroup } from '@/types/story';
import { StoryViewersModal } from './StoryViewersModal';

interface StoryViewerProps {
  groups: StoryGroup[];
  initialGroupIndex: number;
  onClose: () => void;
  onChanged: () => void;
}

const IMAGE_DURATION_MS = 5000;

export function StoryViewer({ groups, initialGroupIndex, onClose, onChanged }: StoryViewerProps) {
  const [groupIndex, setGroupIndex] = useState(initialGroupIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [viewerTotal, setViewerTotal] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const nextRef = useRef<() => void>(() => undefined);

  const group = groups[groupIndex];
  const story: Story | undefined = group?.stories[storyIndex];

  const goNext = useCallback(() => {
    const currentGroup = groups[groupIndex];
    if (currentGroup && storyIndex + 1 < currentGroup.stories.length) {
      setStoryIndex((index) => index + 1);
      return;
    }
    if (groupIndex + 1 < groups.length) {
      setGroupIndex((index) => index + 1);
      setStoryIndex(0);
      return;
    }
    onClose();
  }, [groups, groupIndex, storyIndex, onClose]);

  nextRef.current = goNext;

  const goPrevious = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex((index) => index - 1);
      return;
    }
    if (groupIndex > 0) {
      const previousGroup = groups[groupIndex - 1];
      setGroupIndex((index) => index - 1);
      setStoryIndex(Math.max(0, previousGroup.stories.length - 1));
      return;
    }
    setProgress(0);
  }, [groups, groupIndex, storyIndex]);

  useEffect(() => {
    setProgress(0);
    setPaused(false);
    setConfirmDelete(false);
  }, [groupIndex, storyIndex]);

  const storyId = story?.id;
  const storyIsOwner = story?.isOwner;

  useEffect(() => {
    setViewerTotal(null);
  }, [storyId]);

  // Record a view only when another user actually opens the story.
  useEffect(() => {
    if (!storyId || storyIsOwner) return;
    void storiesService.recordView(storyId).catch(() => undefined);
  }, [storyId, storyIsOwner]);

  useEffect(() => {
    if (!story || paused || viewersOpen || confirmDelete) return;
    if (story.media.type === 'video') return;
    const interval = window.setInterval(() => {
      setProgress((value) => Math.min(100, value + (50 / IMAGE_DURATION_MS) * 100));
    }, 50);
    return () => window.clearInterval(interval);
  }, [story, paused, viewersOpen, confirmDelete]);

  useEffect(() => {
    if (progress >= 100) nextRef.current();
  }, [progress]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (paused || viewersOpen || confirmDelete) {
      video.pause();
      return;
    }
    video.muted = muted;
    void video.play().catch(() => {
      video.muted = true;
      setMuted(true);
      void video.play().catch(() => undefined);
    });
  }, [paused, viewersOpen, confirmDelete, muted, groupIndex, storyIndex]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (viewersOpen) return;
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') goNext();
      if (event.key === 'ArrowLeft') goPrevious();
      if (event.key === ' ') {
        event.preventDefault();
        setPaused((value) => !value);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, goNext, goPrevious, viewersOpen]);

  useEffect(() => {
    if (!group) onClose();
  }, [group, onClose]);

  const handleDelete = async () => {
    if (!story || deleting) return;
    setDeleting(true);
    try {
      await storiesService.deleteStory(story.id);
      toastSuccess('Story deleted');
      onChanged();
      onClose();
    } catch (caught) {
      toastError('Could not delete story', getErrorMessage(caught));
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (!group || !story) return null;

  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-[#030612]">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-[#030612]/85 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <motion.div
        key={`${groupIndex}-${storyIndex}`}
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="relative z-10 flex h-full w-full max-w-[430px] flex-col overflow-hidden bg-black sm:h-[92vh] sm:rounded-3xl sm:shadow-lift"
      >
        <div className="absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/75 to-transparent px-3 pb-8 pt-3">
          <div className="flex gap-1">
            {group.stories.map((item, index) => (
              <div key={item.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                <div
                  className="h-full rounded-full bg-white transition-[width] duration-100 ease-linear"
                  style={{
                    width:
                      index < storyIndex
                        ? '100%'
                        : index === storyIndex
                          ? `${progress}%`
                          : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-3">
            <Avatar src={group.user.avatarUrl} name={group.user.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">{group.user.username}</p>
              <p className="text-[11px] text-white/70">{timeAgo(story.createdAt)}</p>
            </div>

            {story.isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => setViewersOpen(true)}
                  aria-label={`View ${viewerTotal ?? story.viewCount ?? 0} story viewers`}
                  className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {viewerTotal ?? story.viewCount ?? 0}
                </button>
                <IconButton
                  label="Delete story"
                  size="sm"
                  className="text-white hover:bg-white/15"
                  onClick={() => {
                    setPaused(true);
                    setConfirmDelete(true);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              </>
            )}
            <IconButton
              label="Close stories"
              size="sm"
              className="text-white hover:bg-white/15"
              onClick={onClose}
            >
              <X className="h-5 w-5" />
            </IconButton>
          </div>
        </div>

        <div
          className="relative flex h-full w-full items-center justify-center"
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        >
          {story.media.type === 'video' ? (
            <video
              ref={videoRef}
              key={story.id}
              src={story.media.url}
              className="max-h-full max-w-full object-contain"
              playsInline
              autoPlay
              muted={muted}
              onTimeUpdate={(event) => {
                const video = event.currentTarget;
                if (video.duration > 0) setProgress((video.currentTime / video.duration) * 100);
              }}
              onEnded={() => goNext()}
              onClick={(event) => event.stopPropagation()}
            />
          ) : (
            <img
              key={story.id}
              src={story.media.url}
              alt={`${group.user.username} story`}
              className="max-h-full max-w-full object-contain"
              draggable={false}
            />
          )}

          <button
            type="button"
            aria-label="Previous story"
            onClick={(event) => {
              event.stopPropagation();
              goPrevious();
            }}
            className="absolute left-0 top-16 flex h-[calc(100%-8rem)] w-1/4 items-center justify-start pl-1 text-white/35 transition hover:text-white/70"
          >
            <ChevronLeft className="h-7 w-7" />
          </button>
          <button
            type="button"
            aria-label="Next story"
            onClick={(event) => {
              event.stopPropagation();
              goNext();
            }}
            className="absolute right-0 top-16 flex h-[calc(100%-8rem)] w-1/4 items-center justify-end pr-1 text-white/35 transition hover:text-white/70"
          >
            <ChevronRight className="h-7 w-7" />
          </button>

          {paused && (
            <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/45 p-4 text-white backdrop-blur">
              <Pause className="h-6 w-6" />
            </span>
          )}
        </div>

        <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-4 pb-4 pt-10">
          {story.media.type === 'video' ? (
            <button
              type="button"
              onClick={() => setMuted((value) => !value)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur hover:bg-white/20"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              {muted ? 'Sound off' : 'Sound on'}
            </button>
          ) : (
            <span className="text-[11px] text-white/60">
              {paused ? 'Paused' : 'Tap and hold to pause'}
            </span>
          )}
          <span className="text-[11px] font-medium text-white/60">
            {storyIndex + 1}/{group.stories.length}
          </span>
        </div>

        <AnimatePresence>
          {confirmDelete && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm"
            >
              <div className="w-full max-w-[300px] rounded-3xl border border-line bg-surface p-5 text-center">
                <h3 className="text-base font-bold text-ink">Delete this story?</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  It will be removed for everyone. This cannot be undone.
                </p>
                <div className="mt-4 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    onClick={() => {
                      setConfirmDelete(false);
                      setPaused(false);
                    }}
                  >
                    Keep
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    fullWidth
                    loading={deleting}
                    onClick={() => void handleDelete()}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {deleting && (
          <span className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 text-white">
            <Loader2 className="h-6 w-6 animate-spin" />
          </span>
        )}
      </motion.div>

      <StoryViewersModal
        open={viewersOpen}
        storyId={story.id}
        onClose={() => setViewersOpen(false)}
        onTotalChange={setViewerTotal}
      />
    </div>,
    document.body,
  );
}
