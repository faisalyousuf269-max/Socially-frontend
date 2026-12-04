import axios from 'axios';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  Globe2,
  ImagePlus,
  Loader2,
  Search,
  Settings2,
  UploadCloud,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormAlert } from '@/components/ui/FormAlert';
import { Avatar } from '@/components/ui/Avatar';
import { uploadsService } from '@/services/uploads.service';
import { storiesService } from '@/services/stories.service';
import { searchService } from '@/services/search.service';
import { appConfig } from '@/config/env';
import { toastInfo, toastSuccess } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import { formatBytes } from '@/utils/format';
import { notifyStoriesUpdated } from '@/utils/stories-events';
import { cn } from '@/utils/cn';
import type { CreateStoryPayload, StoryAudience } from '@/types/story';
import type { UserSummary } from '@/types/user';
import { CloseFriendsModal } from './CloseFriendsModal';

interface StoryComposerProps {
  open: boolean;
  onClose: () => void;
  onPublished?: () => void;
}

const VIDEO_TYPES = ['video/mp4', 'video/webm'];
const MAX_VIDEO_SECONDS = 60;

const audienceOptions: Array<{
  value: StoryAudience;
  label: string;
  description: string;
  icon: typeof Globe2;
}> = [
  { value: 'public', label: 'Public', description: 'Anyone who can see your profile', icon: Globe2 },
  { value: 'close_friends', label: 'Close friends', description: 'Only your close friends list', icon: Users },
  { value: 'selected', label: 'Selected', description: 'Only people you choose', icon: UserCheck },
];

export function StoryComposer({ open, onClose, onPublished }: StoryComposerProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [audience, setAudience] = useState<StoryAudience>('public');
  const [selected, setSelected] = useState<UserSummary[]>([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserSummary[]>([]);
  const [closeFriends, setCloseFriends] = useState<UserSummary[]>([]);
  const [closeFriendsOpen, setCloseFriendsOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const clearMedia = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setFile(null);
    setPreviewUrl(null);
    setMediaType(null);
    setVideoDuration(null);
    setProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  useEffect(() => {
    if (!open) return;
    setError(null);
    setAudience('public');
    setSelected([]);
    setQuery('');
    setResults([]);
    setUploading(false);
    setProgress(0);
    clearMedia();
    storiesService
      .getCloseFriends()
      .then((data) => setCloseFriends(data.users))
      .catch(() => undefined);
  }, [open]);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults([]);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      searchService
        .getSuggestions(query.trim(), 8)
        .then((data) => {
          if (active) setResults(data.users);
        })
        .catch(() => undefined);
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      abortRef.current?.abort();
    },
    [],
  );

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0];
    event.target.value = '';
    if (!next) return;

    setError(null);
    const isImage = appConfig.acceptedImageTypes.includes(next.type);
    const isVideo = VIDEO_TYPES.includes(next.type);
    if (!isImage && !isVideo) {
      setError('Choose a JPG, PNG, WebP image or an MP4/WebM video.');
      return;
    }
    const maxBytes = isVideo ? appConfig.maxStoryVideoBytes : appConfig.maxStoryImageBytes;
    if (next.size > maxBytes) {
      setError(
        `That file is ${formatBytes(next.size)}. Story ${isVideo ? 'videos' : 'images'} can be up to ${formatBytes(maxBytes)}.`,
      );
      return;
    }

    clearMedia();
    const url = URL.createObjectURL(next);
    objectUrlRef.current = url;
    setFile(next);
    setPreviewUrl(url);
    setMediaType(isImage ? 'image' : 'video');
    setVideoDuration(null);
  };

  const handleVideoMetadata = (duration: number) => {
    setVideoDuration(duration);
    if (duration > MAX_VIDEO_SECONDS) {
      setError(`Story videos must be ${MAX_VIDEO_SECONDS} seconds or shorter.`);
    }
  };

  const toggleSelected = (user: UserSummary) => {
    setSelected((current) =>
      current.some((item) => item.id === user.id)
        ? current.filter((item) => item.id !== user.id)
        : [...current, user],
    );
  };

  const cancelUpload = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setUploading(false);
    setProgress(0);
    toastInfo('Upload canceled', 'Your story was not published.');
  };

  const publish = async () => {
    if (!file || uploading) return;
    if (mediaType === 'video' && (videoDuration === null || videoDuration > MAX_VIDEO_SECONDS)) {
      setError(`Story videos must be ${MAX_VIDEO_SECONDS} seconds or shorter.`);
      return;
    }
    if (audience === 'selected' && selected.length === 0) {
      setError('Choose at least one person for a selected audience.');
      return;
    }

    setError(null);
    setUploading(true);
    setProgress(0);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const asset = await uploadsService.uploadStory(file, {
        signal: controller.signal,
        onProgress: setProgress,
      });

      if (asset.resourceType === 'video' && (asset.duration ?? 0) > MAX_VIDEO_SECONDS) {
        throw new Error(`Story videos must be ${MAX_VIDEO_SECONDS} seconds or shorter.`);
      }

      const payload: CreateStoryPayload = {
        media: { url: asset.url, publicId: asset.publicId, type: asset.resourceType },
        audience,
        audienceUserIds: audience === 'selected' ? selected.map((user) => user.id) : undefined,
      };
      await storiesService.createStory(payload);

      toastSuccess('Story published', 'Your story is live for 24 hours.');
      notifyStoriesUpdated();
      onPublished?.();
      onClose();
    } catch (caught) {
      if (axios.isCancel(caught) || (caught as { code?: string })?.code === 'ERR_CANCELED') {
        return;
      }
      setError(getErrorMessage(caught));
    } finally {
      abortRef.current = null;
      setUploading(false);
    }
  };

  const closeComposer = () => {
    if (uploading) {
      abortRef.current?.abort();
    }
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={closeComposer}
        title="Create a story"
        description="Share a moment that disappears after 24 hours."
        size="md"
      >
        <div className="space-y-5">
          {error && <FormAlert title="Could not publish story">{error}</FormAlert>}

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept={[...appConfig.acceptedImageTypes, ...VIDEO_TYPES].join(',')}
              onChange={handleFile}
              className="sr-only"
              aria-label="Choose story media"
              disabled={uploading}
            />

            {file && previewUrl ? (
              <div className="relative overflow-hidden rounded-2xl border border-line bg-black">
                {mediaType === 'video' ? (
                  <video
                    src={previewUrl}
                    className="max-h-[320px] w-full object-contain"
                    controls
                    playsInline
                    onLoadedMetadata={(event) => handleVideoMetadata(event.currentTarget.duration)}
                  />
                ) : (
                  <img src={previewUrl} alt="Story preview" className="max-h-[320px] w-full object-contain" />
                )}
                {!uploading && (
                  <button
                    type="button"
                    onClick={clearMedia}
                    aria-label="Remove selected media"
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <div className="flex items-center justify-between gap-2 border-t border-line bg-surface px-3 py-2">
                  <span className="truncate text-[11px] text-muted">{file.name}</span>
                  <span className="shrink-0 text-[11px] text-muted">
                    {mediaType === 'video' && videoDuration !== null
                      ? `${Math.round(videoDuration)}s`
                      : formatBytes(file.size)}
                  </span>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line bg-canvas/40 px-6 py-12 text-center transition hover:border-brand"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                  <ImagePlus className="h-6 w-6" />
                </span>
                <span className="text-sm font-bold text-ink">Choose a photo or video</span>
                <span className="text-xs text-muted">
                  JPG, PNG, WebP up to {formatBytes(appConfig.maxStoryImageBytes)}, MP4/WebM up to{' '}
                  {formatBytes(appConfig.maxStoryVideoBytes)}. Videos max {MAX_VIDEO_SECONDS}s.
                </span>
              </button>
            )}

            {file && !uploading && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-2"
                onClick={() => fileInputRef.current?.click()}
                leftIcon={<UploadCloud className="h-3.5 w-3.5" />}
              >
                Replace media
              </Button>
            )}
          </div>

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-muted">Who can see this?</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {audienceOptions.map((option) => {
                const Icon = option.icon;
                const active = audience === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={uploading}
                    onClick={() => setAudience(option.value)}
                    className={cn(
                      'relative rounded-2xl border p-3 text-left transition',
                      active
                        ? 'border-brand bg-brand/5 shadow-[0_0_0_1px] shadow-brand/30'
                        : 'border-line hover:bg-line/20',
                    )}
                  >
                    <Icon className={cn('h-4 w-4', active ? 'text-brand' : 'text-muted')} />
                    <p className="mt-2 text-xs font-bold text-ink">{option.label}</p>
                    <p className="mt-0.5 text-[10px] leading-snug text-muted">{option.description}</p>
                    {active && (
                      <span className="brand-gradient absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full text-[#1a140b]">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {audience === 'close_friends' && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/40 px-3 py-2.5">
              <p className="text-xs text-muted">
                {closeFriends.length > 0
                  ? `${closeFriends.length} close ${closeFriends.length === 1 ? 'friend' : 'friends'} will see this story.`
                  : 'Your close friends list is empty, so only you will see this story.'}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCloseFriendsOpen(true)}
                leftIcon={<Settings2 className="h-3.5 w-3.5" />}
              >
                Manage
              </Button>
            </div>
          )}

          {audience === 'selected' && (
            <div>
              <Input
                label="Choose people"
                placeholder="Search by name or username"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoComplete="off"
              />
              {selected.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selected.map((user) => (
                    <span
                      key={user.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand"
                    >
                      @{user.username}
                      <button
                        type="button"
                        onClick={() => toggleSelected(user)}
                        aria-label={`Remove ${user.username}`}
                        className="rounded-full p-0.5 hover:bg-brand/20"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {query.trim().length >= 2 && (
                <ul className="mt-2 max-h-40 overflow-y-auto rounded-2xl border border-line p-1.5">
                  {results.filter((user) => !selected.some((item) => item.id === user.id)).length === 0 ? (
                    <li className="px-2 py-3 text-center text-[11px] text-muted">
                      <Search className="mr-1 inline h-3 w-3" /> No people found.
                    </li>
                  ) : (
                    results
                      .filter((user) => !selected.some((item) => item.id === user.id))
                      .map((user) => (
                        <li key={user.id}>
                          <button
                            type="button"
                            onClick={() => toggleSelected(user)}
                            className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left hover:bg-line/30"
                          >
                            <Avatar src={user.avatarUrl} name={user.name} size="xs" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-semibold text-ink">{user.name}</span>
                              <span className="block truncate text-[11px] text-muted">@{user.username}</span>
                            </span>
                            <span className="text-[10px] font-semibold text-brand">Select</span>
                          </button>
                        </li>
                      ))
                  )}
                </ul>
              )}
            </div>
          )}

          {uploading && (
            <div className="rounded-2xl border border-line bg-canvas/40 p-3">
              <div className="flex items-center justify-between text-[11px] font-semibold text-ink">
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Uploading story
                </span>
                <span>{progress}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full brand-gradient transition-[width] duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            {uploading ? (
              <Button variant="outline" size="sm" onClick={cancelUpload}>
                Cancel upload
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={closeComposer}>
                Cancel
              </Button>
            )}
            <Button
              size="sm"
              loading={uploading}
              disabled={!file || uploading || Boolean(error && mediaType === 'video' && (videoDuration ?? 0) > MAX_VIDEO_SECONDS)}
              onClick={() => void publish()}
              leftIcon={<UploadCloud className="h-3.5 w-3.5" />}
            >
              Share story
            </Button>
          </div>
        </div>
      </Modal>

      <CloseFriendsModal
        open={closeFriendsOpen}
        onClose={() => setCloseFriendsOpen(false)}
        onChanged={() => {
          storiesService
            .getCloseFriends()
            .then((data) => setCloseFriends(data.users))
            .catch(() => undefined);
        }}
      />
    </>
  );
}
