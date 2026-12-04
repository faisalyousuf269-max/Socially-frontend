import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type SyntheticEvent,
} from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  Camera,
  Clapperboard,
  Film,
  Hash,
  ImagePlus,
  Loader2,
  MapPin,
  RefreshCw,
  Scissors,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { Textarea } from '@/components/ui/Textarea';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { MediaSourceSheet } from '@/components/media/MediaSourceSheet';
import { CameraCapture } from '@/components/media/CameraCapture';
import { AudiencePicker } from '@/components/media/AudiencePicker';
import { createPostSchema, type CreatePostValues } from '@/schemas/forms.schema';
import { appConfig } from '@/config/env';
import { uploadsService } from '@/services/uploads.service';
import { postsService } from '@/services/posts.service';
import { useAuthStore } from '@/store/auth.store';
import { toastSuccess } from '@/store/toast.store';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { extractHashtags, formatBytes } from '@/utils/format';
import { getErrorMessage } from '@/utils/api-error';
import {
  applyVideoTrim,
  captureVideoFrame,
  formatDuration,
  isAcceptedImage,
  isAcceptedVideo,
  readVideoDuration,
  supportsInAppCamera,
} from '@/utils/media';
import type { PostVisibility, UploadedAsset } from '@/types/post';
import { cn } from '@/utils/cn';

type UploadStage = 'idle' | 'video' | 'cover' | 'publishing';

export default function ReelCreatePage() {
  useDocumentTitle('Create reel');
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const coverPreviewUrlRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const selectionRef = useRef(0);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [coverAsset, setCoverAsset] = useState<UploadedAsset | null>(null);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [videoAsset, setVideoAsset] = useState<UploadedAsset | null>(null);
  const [progress, setProgress] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [stage, setStage] = useState<UploadStage>('idle');
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreatePostValues>({
    resolver: zodResolver(createPostSchema),
    defaultValues: { caption: '', location: '', visibility: 'public' },
  });

  const caption = watch('caption') ?? '';
  const visibility = (watch('visibility') ?? 'public') as PostVisibility;
  const hashtags = extractHashtags(caption);
  const busy = publishing;
  const isTrimmed =
    duration !== null && (trimStart > 0.05 || trimEnd < duration - 0.05);
  const trimmedDuration = duration !== null ? Math.max(0, trimEnd - trimStart) : null;

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      if (coverPreviewUrlRef.current) URL.revokeObjectURL(coverPreviewUrlRef.current);
    };
  }, []);

  const clearPreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
  };

  const clearCover = () => {
    if (coverPreviewUrlRef.current) {
      URL.revokeObjectURL(coverPreviewUrlRef.current);
      coverPreviewUrlRef.current = null;
    }
    setCoverFile(null);
    setCoverPreviewUrl(null);
    setCoverAsset(null);
    setCoverError(null);
  };

  const setCoverFromFile = (selected: File) => {
    setCoverError(null);
    if (!isAcceptedImage(selected)) {
      setCoverError('Choose a JPG, PNG or WebP image for the cover.');
      return;
    }
    if (selected.size > appConfig.maxPostImageBytes) {
      setCoverError(
        `That cover is ${formatBytes(selected.size)}. Covers can be up to ${formatBytes(appConfig.maxPostImageBytes)}.`,
      );
      return;
    }
    if (coverPreviewUrlRef.current) URL.revokeObjectURL(coverPreviewUrlRef.current);
    const url = URL.createObjectURL(selected);
    coverPreviewUrlRef.current = url;
    setCoverFile(selected);
    setCoverPreviewUrl(url);
    setCoverAsset(null);
  };

  const selectVideo = async (selected: File | null) => {
    const token = selectionRef.current + 1;
    selectionRef.current = token;

    if (!selected) return;

    setMediaError(null);
    setServerError(null);

    if (!isAcceptedVideo(selected)) {
      setMediaError('Choose an MP4, WebM or MOV video.');
      return;
    }
    if (selected.size > appConfig.maxReelBytes) {
      setMediaError(
        `That video is ${formatBytes(selected.size)}. The maximum for a reel is ${formatBytes(appConfig.maxReelBytes)}.`,
      );
      return;
    }

    const url = URL.createObjectURL(selected);
    let seconds: number | null = null;
    try {
      seconds = await readVideoDuration(url);
    } catch {
      seconds = null;
    }

    if (selectionRef.current !== token) {
      URL.revokeObjectURL(url);
      return;
    }

    if (seconds !== null && seconds > appConfig.maxReelDurationSeconds) {
      URL.revokeObjectURL(url);
      setMediaError(
        `Reels must be ${appConfig.maxReelDurationSeconds} seconds or shorter. That video is ${formatDuration(seconds)}.`,
      );
      return;
    }

    clearPreview();
    clearCover();
    previewUrlRef.current = url;
    setPreviewUrl(url);
    setDuration(seconds);
    setTrimStart(0);
    setTrimEnd(seconds ?? 0);
    setVideoAsset(null);
    setProgress(0);
    setFile(selected);
  };

  const handleGalleryChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0] ?? null;
    event.target.value = '';
    void selectVideo(next);
  };

  const handleCameraFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0] ?? null;
    event.target.value = '';
    void selectVideo(next);
  };

  const handleCoverChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (next) setCoverFromFile(next);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (busy) return;
    void selectVideo(event.dataTransfer.files?.[0] ?? null);
  };

  const openGallery = () => {
    setSourceOpen(false);
    galleryInputRef.current?.click();
  };

  const openCamera = () => {
    setSourceOpen(false);
    if (supportsInAppCamera('video')) {
      setCameraOpen(true);
    } else {
      cameraInputRef.current?.click();
    }
  };

  const handleCameraCapture = (recorded: File) => {
    void selectVideo(recorded);
  };

  const removeFile = () => {
    if (busy) return;
    selectionRef.current += 1;
    clearPreview();
    clearCover();
    setFile(null);
    setDuration(null);
    setTrimStart(0);
    setTrimEnd(0);
    setVideoAsset(null);
    setProgress(0);
    setMediaError(null);
    setStage('idle');
  };

  const updateTrimStart = (value: number) => {
    if (duration === null) return;
    setTrimStart(Math.min(Math.max(0, value), Math.max(0, trimEnd - 0.5)));
  };

  const updateTrimEnd = (value: number) => {
    if (duration === null) return;
    setTrimEnd(Math.min(duration, Math.max(trimStart + 0.5, value)));
  };

  const handleVideoTimeUpdate = (event: SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    if (!isTrimmed) return;
    if (video.currentTime > trimEnd) {
      video.currentTime = trimStart;
    } else if (video.currentTime < trimStart) {
      video.currentTime = trimStart;
    }
  };

  const captureCover = async () => {
    const video = videoRef.current;
    if (!video) {
      setCoverError('Select a video first.');
      return;
    }
    const lower = duration !== null ? trimStart : 0;
    const upper = duration !== null ? Math.max(trimStart, trimEnd - 0.05) : video.currentTime;
    const time = Math.min(Math.max(video.currentTime, lower), upper);
    try {
      const frame = await captureVideoFrame(video, time);
      setCoverFromFile(frame);
    } catch {
      setCoverError('We could not capture that frame. Try another moment.');
    }
  };

  const cancelUpload = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setProgress(0);
    setServerError('Upload cancelled. Your video and edits are still here.');
  };

  const onSubmit = handleSubmit(async (values) => {
    if (!file) {
      setMediaError('Choose a video before publishing your reel.');
      return;
    }

    setMediaError(null);
    setServerError(null);
    setPublishing(true);
    setProgress(0);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let asset = videoAsset;
      if (!asset) {
        setStage('video');
        asset = await uploadsService.uploadReel(file, {
          signal: controller.signal,
          onProgress: setProgress,
        });
        setVideoAsset(asset);
      }

      if (controller.signal.aborted) return;

      let cover = coverAsset;
      if (!cover && coverFile) {
        setStage('cover');
        setProgress(0);
        cover = await uploadsService.uploadImage(coverFile, {
          signal: controller.signal,
          onProgress: setProgress,
        });
        setCoverAsset(cover);
      }

      if (controller.signal.aborted) return;

      setStage('publishing');

      const videoUrl =
        duration !== null
          ? applyVideoTrim(asset.url, trimStart, trimEnd, duration)
          : asset.url;

      await postsService.createPost({
        caption: values.caption,
        location: values.location?.trim() || undefined,
        visibility: values.visibility,
        cover: cover ? { url: cover.url, publicId: cover.publicId } : undefined,
        media: [
          {
            url: videoUrl,
            publicId: asset.publicId,
            type: 'video',
            width: asset.width,
            height: asset.height,
          },
        ],
      });

      clearPreview();
      clearCover();
      setFile(null);
      setDuration(null);
      setTrimStart(0);
      setTrimEnd(0);
      setVideoAsset(null);
      toastSuccess('Reel published', 'Your reel is live in the Reels feed.');
      navigate('/reels');
    } catch (error) {
      if (
        axios.isCancel(error) ||
        (error as { code?: string })?.code === 'ERR_CANCELED' ||
        (error as { name?: string })?.name === 'AbortError'
      ) {
        return;
      }
      setServerError(getErrorMessage(error));
    } finally {
      abortRef.current = null;
      setPublishing(false);
      setStage('idle');
    }
  });

  return (
    <div className="mx-auto w-full max-w-[760px] pb-28 lg:pb-0">
      <PageHeader
        eyebrow="Create reel"
        title="Create a reel"
        description="Record or choose a video, trim it, pick a cover and publish. Nothing is posted until the upload succeeds."
        actions={
          <Button
            onClick={() => void onSubmit()}
            loading={publishing}
            disabled={!file || publishing}
            leftIcon={<UploadCloud className="h-4 w-4" />}
            className="hidden sm:inline-flex"
          >
            {stage === 'video'
              ? `Uploading ${progress}%`
              : stage === 'cover'
                ? `Uploading cover ${progress}%`
                : 'Publish reel'}
          </Button>
        }
      />

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_280px]">
        <div className="surface-card p-4 sm:p-6">
          {serverError && (
            <FormAlert title="Could not publish reel" className="mb-4">
              {serverError} Your video and caption stay on this screen so you can try again.
            </FormAlert>
          )}
          {mediaError && (
            <FormAlert variant="error" className="mb-4">
              {mediaError}
            </FormAlert>
          )}

          <div
            onDragOver={(event) => {
              event.preventDefault();
              if (!busy) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={cn(
              'overflow-hidden rounded-2xl border-2 border-dashed transition-colors',
              dragging ? 'border-brand bg-brand/5' : 'border-line bg-canvas/40',
            )}
          >
            {!previewUrl ? (
              <div className="px-4 py-8 sm:px-6 sm:py-10">
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={openCamera}
                    disabled={busy}
                    className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface px-4 py-7 text-center transition-colors hover:border-brand/50 hover:bg-brand/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                      <Camera className="h-6 w-6" />
                    </span>
                    <span className="mt-3 text-sm font-bold text-ink">Record a video</span>
                    <span className="mt-1 text-[11px] leading-relaxed text-muted">
                      Use your camera and microphone to record a reel.
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={openGallery}
                    disabled={busy}
                    className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface px-4 py-7 text-center transition-colors hover:border-brand/50 hover:bg-brand/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                      <Film className="h-6 w-6" />
                    </span>
                    <span className="mt-3 text-sm font-bold text-ink">Choose from gallery</span>
                    <span className="mt-1 text-[11px] leading-relaxed text-muted">
                      Pick an MP4, WebM or MOV video from this device.
                    </span>
                  </button>
                </div>
                <p className="mt-4 text-center text-[10px] leading-relaxed text-muted">
                  Up to {formatBytes(appConfig.maxReelBytes)} and{' '}
                  {appConfig.maxReelDurationSeconds}s. You can also drag and drop a video here.
                </p>
              </div>
            ) : (
              <div className="relative bg-black">
                <video
                  ref={videoRef}
                  src={previewUrl}
                  controls
                  playsInline
                  onTimeUpdate={handleVideoTimeUpdate}
                  onPlay={(event) => {
                    if (!isTrimmed) return;
                    const video = event.currentTarget;
                    if (video.currentTime < trimStart || video.currentTime > trimEnd) {
                      video.currentTime = trimStart;
                    }
                  }}
                  className="mx-auto max-h-[68vh] w-full object-contain"
                />
                {duration !== null && (
                  <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/60 px-2 py-1 text-[11px] font-bold text-white backdrop-blur">
                    {formatDuration(duration)}
                  </span>
                )}
                <div className="absolute right-3 top-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSourceOpen(true)}
                    disabled={busy}
                    aria-label="Replace video"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/75 disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={removeFile}
                    disabled={busy}
                    aria-label="Remove video"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/75 disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {(stage === 'video' || stage === 'cover') && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-8">
                    <div className="flex items-center gap-2">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                        <div
                          className="h-full rounded-full bg-white transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-white">
                        {stage === 'cover' ? `Cover ${progress}%` : `${progress}%`}
                      </span>
                      <button
                        type="button"
                        onClick={cancelUpload}
                        className="rounded-full bg-black/60 px-2 py-1 text-[10px] font-bold text-white"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
                {videoAsset && stage === 'idle' && (
                  <span className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-success px-2 py-1 text-[10px] font-bold text-white">
                    <Clapperboard className="h-3 w-3" /> Video uploaded
                  </span>
                )}
              </div>
            )}

            <input
              ref={galleryInputRef}
              type="file"
              accept="video/*"
              className="sr-only"
              onChange={handleGalleryChange}
              disabled={busy}
              aria-label="Choose a reel video"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="video/*"
              capture="environment"
              className="sr-only"
              onChange={handleCameraFileChange}
              disabled={busy}
              aria-label="Record a reel with your device camera"
            />
          </div>

          {previewUrl && (
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_180px]">
              <div className="rounded-2xl border border-line bg-canvas/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Scissors className="h-3.5 w-3.5 text-brand" />
                    <p className="text-xs font-bold text-ink">Trim video</p>
                  </div>
                  {duration !== null && isTrimmed && (
                    <button
                      type="button"
                      onClick={() => {
                        setTrimStart(0);
                        setTrimEnd(duration);
                        if (videoRef.current) videoRef.current.currentTime = 0;
                      }}
                      disabled={busy}
                      className="text-[10px] font-bold text-brand hover:underline disabled:opacity-50"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {duration === null ? (
                  <p className="mt-2 text-[11px] leading-relaxed text-muted">
                    Your browser could not read the length of this video, so trimming is unavailable.
                    Videos longer than {appConfig.maxReelDurationSeconds}s cannot be published.
                  </p>
                ) : (
                  <>
                    <p className="mt-1.5 text-[10px] font-medium text-muted">
                      {formatDuration(trimStart)} – {formatDuration(trimEnd)}
                      {trimmedDuration !== null && (
                        <span className="text-ink"> · {formatDuration(trimmedDuration)} selected</span>
                      )}
                    </p>
                    <label className="mt-3 block text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                      Start
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, trimEnd - 0.5)}
                        step={0.1}
                        value={trimStart}
                        disabled={busy}
                        onChange={(event) => updateTrimStart(Number(event.target.value))}
                        className="mt-1 w-full accent-brand"
                      />
                    </label>
                    <label className="mt-2 block text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                      End
                      <input
                        type="range"
                        min={Math.min(duration, trimStart + 0.5)}
                        max={duration}
                        step={0.1}
                        value={trimEnd}
                        disabled={busy}
                        onChange={(event) => updateTrimEnd(Number(event.target.value))}
                        className="mt-1 w-full accent-brand"
                      />
                    </label>
                    <p className="mt-2 text-[10px] leading-relaxed text-muted">
                      {isTrimmed
                        ? 'Only the selected range will be published.'
                        : 'Drag either handle to publish part of this video.'}
                    </p>
                  </>
                )}
              </div>

              <div className="rounded-2xl border border-line bg-canvas/40 p-3">
                <p className="text-xs font-bold text-ink">Reel cover</p>
                <div className="mt-2 flex gap-2">
                  <div className="relative flex aspect-[9/16] w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black/20">
                    {coverPreviewUrl ? (
                      <img
                        src={coverPreviewUrl}
                        alt="Reel cover preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Film className="h-5 w-5 text-muted" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] leading-relaxed text-muted">
                      Choose a frame from the video or an image from your gallery.
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void captureCover()}
                        disabled={busy || !previewUrl}
                        leftIcon={<Camera className="h-3 w-3" />}
                      >
                        Current frame
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => coverInputRef.current?.click()}
                        disabled={busy}
                        leftIcon={<ImagePlus className="h-3 w-3" />}
                      >
                        Gallery
                      </Button>
                    </div>
                    {coverFile && (
                      <button
                        type="button"
                        onClick={clearCover}
                        disabled={busy}
                        className="mt-2 text-[10px] font-bold text-muted hover:text-danger disabled:opacity-50"
                      >
                        Remove cover
                      </button>
                    )}
                  </div>
                </div>
                {coverError && (
                  <p className="mt-2 text-[10px] font-medium text-danger" role="alert">
                    {coverError}
                  </p>
                )}
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleCoverChange}
                  disabled={busy}
                  aria-label="Choose a reel cover image"
                />
              </div>
            </div>
          )}

          <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
            <div className="flex items-start gap-3">
              {user && <Avatar src={user.avatarUrl} name={user.name} size="sm" className="mt-1" />}
              <div className="flex-1">
                <Textarea
                  {...register('caption')}
                  label="Caption"
                  placeholder="Describe your reel… add #hashtags to help people discover it."
                  rows={4}
                  maxLength={appConfig.maxCaptionLength}
                  counter={`${caption.length}/${appConfig.maxCaptionLength}`}
                  error={errors.caption?.message}
                />
              </div>
            </div>

            {hashtags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Hash className="h-3.5 w-3.5 text-brand" />
                {hashtags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                {...register('location')}
                label="Location"
                placeholder="Add a location"
                icon={<MapPin className="h-4 w-4" />}
                maxLength={120}
                error={errors.location?.message}
                disabled={busy}
              />
              <AudiencePicker
                value={visibility}
                onChange={(next) => setValue('visibility', next, { shouldDirty: true })}
                disabled={busy}
              />
              <input type="hidden" {...register('visibility')} />
            </div>

            {publishing && (
              <div className="flex items-center gap-2 rounded-xl border border-line bg-canvas/50 px-3 py-2 text-[11px] font-semibold text-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {stage === 'video'
                  ? `Uploading your video… ${progress}%`
                  : stage === 'cover'
                    ? `Uploading cover image… ${progress}%`
                    : 'Publishing your reel…'}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-line pt-4">
              <p className="text-[10px] leading-relaxed text-muted">
                Your reel is published only after the video upload finishes.
              </p>
              <Button
                type="submit"
                loading={publishing}
                disabled={!file || publishing}
                leftIcon={<UploadCloud className="h-4 w-4" />}
              >
                Publish reel
              </Button>
            </div>
          </form>
        </div>

        <aside className="space-y-4">
          <div className="surface-card p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-brand" />
              <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink">
                Reel checklist
              </h2>
            </div>
            <ul className="mt-3 space-y-2.5 text-[12px] leading-relaxed text-muted">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                Vertical videos look best; the feed keeps the original aspect ratio.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                Keep it under {appConfig.maxReelDurationSeconds} seconds so it can loop smoothly.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                Pick a cover that makes people want to stop scrolling.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-line bg-surface/60 p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Upload limits</p>
            <dl className="mt-2 space-y-1.5 text-[11px]">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Max duration</dt>
                <dd className="font-semibold text-ink">{appConfig.maxReelDurationSeconds}s</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Max file size</dt>
                <dd className="font-semibold text-ink">{formatBytes(appConfig.maxReelBytes)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Formats</dt>
                <dd className="font-semibold text-ink">MP4, WebM, MOV</dd>
              </div>
            </dl>
            <div className="mt-3 flex items-center gap-1.5 text-[10px] font-medium text-muted">
              {file ? (
                <>
                  <Clapperboard className="h-3 w-3 text-brand" />
                  <span className="truncate">{file.name}</span>
                  {duration !== null ? ` · ${formatDuration(duration)}` : ' · length checked on upload'}
                </>
              ) : (
                <>
                  <AlertCircle className="h-3 w-3" />
                  No video selected yet
                </>
              )}
            </div>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-3 bottom-[calc(5.6rem+env(safe-area-inset-bottom))] z-30 sm:hidden">
        <div className="glass-strong flex items-center gap-3 rounded-2xl p-2.5 shadow-lift">
          <div className="min-w-0 flex-1 px-1">
            <p className="truncate text-[12px] font-bold text-ink">
              {file ? 'Your reel is ready' : 'Choose a video to begin'}
            </p>
            <p className="mt-0.5 truncate text-[10px] text-muted">
              {publishing
                ? stage === 'cover'
                  ? `Uploading cover ${progress}%`
                  : stage === 'video'
                    ? `Uploading video ${progress}%`
                    : 'Publishing your reel…'
                : 'Trim and cover tools are just below.'}
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => void onSubmit()}
            loading={publishing}
            disabled={!file || publishing}
            leftIcon={<UploadCloud className="h-3.5 w-3.5" />}
          >
            Publish
          </Button>
        </div>
      </div>

      <MediaSourceSheet
        open={sourceOpen}
        onClose={() => setSourceOpen(false)}
        onCamera={openCamera}
        onGallery={openGallery}
        mode="video"
        busy={busy}
      />

      <CameraCapture
        open={cameraOpen}
        mode="video"
        maxDuration={appConfig.maxReelDurationSeconds}
        onClose={() => setCameraOpen(false)}
        onCapture={handleCameraCapture}
        onUseSystemCamera={() => cameraInputRef.current?.click()}
        onChooseGallery={openGallery}
      />
    </div>
  );
}
