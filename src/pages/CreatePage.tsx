import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clapperboard,
  Hash,
  ImagePlus,
  Loader2,
  MapPin,
  Pencil,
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
import { ImageEditor } from '@/components/media/ImageEditor';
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
import { isAcceptedImage, supportsInAppCamera } from '@/utils/media';
import type { PostVisibility, UploadedAsset } from '@/types/post';
import { cn } from '@/utils/cn';

interface DraftImage {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: 'pending' | 'uploading' | 'uploaded' | 'error';
  asset?: UploadedAsset;
  error?: string;
}

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function CreatePage() {
  useDocumentTitle('Create post');
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const previewUrls = useRef<Set<string>>(new Set());
  const [images, setImages] = useState<DraftImage[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreatePostValues>({
    resolver: zodResolver(createPostSchema),
    defaultValues: { caption: '', location: '', visibility: 'public' },
  });

  const caption = watch('caption') ?? '';
  const visibility = (watch('visibility') ?? 'public') as PostVisibility;
  const hashtags = extractHashtags(caption);
  const editingImage = images.find((image) => image.id === editingId) ?? null;

  useEffect(() => {
    const urls = previewUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const addFiles = (files: File[], options: { autoEdit?: boolean } = {}) => {
    setImageError(null);
    const remaining = appConfig.maxPostImages - images.length;

    if (remaining <= 0) {
      setImageError(`You can attach up to ${appConfig.maxPostImages} images to one post.`);
      return;
    }

    const accepted: File[] = [];
    const rejected: string[] = [];

    files.forEach((file) => {
      if (!isAcceptedImage(file)) {
        rejected.push(`${file.name} is not a supported image type.`);
        return;
      }
      if (file.size > appConfig.maxPostImageBytes) {
        rejected.push(
          `${file.name} is ${formatBytes(file.size)}. Images can be up to ${formatBytes(appConfig.maxPostImageBytes)}.`,
        );
        return;
      }
      accepted.push(file);
    });

    const limited = accepted.slice(0, remaining);
    if (accepted.length > remaining) {
      rejected.push(`Only ${remaining} more image${remaining === 1 ? '' : 's'} can be added.`);
    }

    const drafts = limited.map<DraftImage>((file) => {
      const previewUrl = URL.createObjectURL(file);
      previewUrls.current.add(previewUrl);
      return {
        id: createId(),
        file,
        previewUrl,
        progress: 0,
        status: 'pending',
      };
    });

    if (drafts.length > 0) setImages((current) => [...current, ...drafts]);
    if (rejected.length > 0) setImageError(rejected.join(' '));
    if (drafts.length === 1 && (options.autoEdit || images.length === 0)) {
      setEditingId(drafts[0].id);
    }
  };

  const handleGalleryChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) addFiles(Array.from(event.target.files));
    event.target.value = '';
  };

  const handleCameraFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) addFiles(Array.from(event.target.files), { autoEdit: true });
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (publishing) return;
    addFiles(Array.from(event.dataTransfer.files));
  };

  const openGallery = () => {
    setSourceOpen(false);
    galleryInputRef.current?.click();
  };

  const openCamera = () => {
    setSourceOpen(false);
    if (supportsInAppCamera('photo')) {
      setCameraOpen(true);
    } else {
      cameraInputRef.current?.click();
    }
  };

  const handleCameraCapture = (file: File) => {
    addFiles([file], { autoEdit: true });
  };

  const applyEdit = (file: File) => {
    if (!editingId) return;
    const target = images.find((image) => image.id === editingId);
    if (!target) return;

    URL.revokeObjectURL(target.previewUrl);
    previewUrls.current.delete(target.previewUrl);
    const previewUrl = URL.createObjectURL(file);
    previewUrls.current.add(previewUrl);

    setImages((current) =>
      current.map((image) =>
        image.id === editingId
          ? {
              ...image,
              file,
              previewUrl,
              progress: 0,
              status: 'pending',
              asset: undefined,
              error: undefined,
            }
          : image,
      ),
    );
    setEditingId(null);
  };

  const removeImage = (id: string) => {
    if (publishing) return;
    setImages((current) => {
      const target = current.find((image) => image.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrls.current.delete(target.previewUrl);
      }
      return current.filter((image) => image.id !== id);
    });
    if (editingId === id) setEditingId(null);
  };

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    setImageError(null);

    if (images.length === 0) {
      setImageError('Add at least one image before publishing.');
      return;
    }

    setPublishing(true);
    const uploadedAssets: UploadedAsset[] = [];

    try {
      for (const image of images) {
        let asset = image.asset;

        if (!asset) {
          setImages((current) =>
            current.map((item) =>
              item.id === image.id
                ? { ...item, status: 'uploading', progress: 0, error: undefined }
                : item,
            ),
          );

          try {
            asset = await uploadsService.uploadImage(image.file, {
              onProgress: (progress) => {
                setImages((current) =>
                  current.map((item) => (item.id === image.id ? { ...item, progress } : item)),
                );
              },
            });
          } catch (uploadError) {
            setImages((current) =>
              current.map((item) =>
                item.id === image.id
                  ? {
                      ...item,
                      status: 'error',
                      error: getErrorMessage(uploadError),
                    }
                  : item,
              ),
            );
            throw uploadError;
          }

          setImages((current) =>
            current.map((item) =>
              item.id === image.id
                ? { ...item, status: 'uploaded', progress: 100, asset }
                : item,
            ),
          );
        }

        uploadedAssets.push(asset);
      }

      const post = await postsService.createPost({
        caption: values.caption,
        location: values.location?.trim() || undefined,
        visibility: values.visibility,
        media: uploadedAssets.map((asset) => ({
          url: asset.url,
          publicId: asset.publicId,
          type: asset.resourceType,
          width: asset.width,
          height: asset.height,
        })),
      });

      images.forEach((image) => {
        URL.revokeObjectURL(image.previewUrl);
        previewUrls.current.delete(image.previewUrl);
      });
      setImages([]);
      reset();
      toastSuccess('Post published', 'Your moment is now live on SOCIALY.');
      navigate(`/post/${post.id}`);
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setPublishing(false);
    }
  });

  return (
    <div className="mx-auto w-full max-w-[760px] pb-28 lg:pb-0">
      <PageHeader
        eyebrow="Create post"
        title="Share a moment"
        description="Take a photo, choose from your gallery, edit it and publish. Nothing is uploaded until you press Publish."
        actions={
          <Button
            onClick={() => void onSubmit()}
            loading={publishing}
            disabled={images.length === 0 || publishing}
            leftIcon={<UploadCloud className="h-4 w-4" />}
            className="hidden sm:inline-flex"
          >
            Publish
          </Button>
        }
      />

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_280px]">
        <div className="surface-card p-4 sm:p-6">
          {serverError && (
            <FormAlert title="Could not publish post" className="mb-4">
              {serverError} Your images and caption remain on this screen so you can try again.
            </FormAlert>
          )}
          {imageError && (
            <FormAlert variant="error" className="mb-4">
              {imageError}
            </FormAlert>
          )}

          <div
            onDragOver={(event) => {
              event.preventDefault();
              if (!publishing) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={cn(
              'rounded-2xl border-2 border-dashed p-4 transition-colors sm:p-5',
              dragging ? 'border-brand bg-brand/5' : 'border-line bg-canvas/40',
            )}
          >
            {images.length === 0 ? (
              <div className="px-1 py-4 sm:px-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={openCamera}
                    disabled={publishing}
                    className="group flex flex-col items-center justify-center rounded-2xl border border-line bg-surface px-4 py-7 text-center transition-colors hover:border-brand/50 hover:bg-brand/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                      <Camera className="h-6 w-6" />
                    </span>
                    <span className="mt-3 text-sm font-bold text-ink">Take a photo</span>
                    <span className="mt-1 text-[11px] leading-relaxed text-muted">
                      Open the camera and capture a new moment.
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={openGallery}
                    disabled={publishing}
                    className="group flex flex-col items-center justify-center rounded-2xl border border-line bg-surface px-4 py-7 text-center transition-colors hover:border-brand/50 hover:bg-brand/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                      <ImagePlus className="h-6 w-6" />
                    </span>
                    <span className="mt-3 text-sm font-bold text-ink">Choose from gallery</span>
                    <span className="mt-1 text-[11px] leading-relaxed text-muted">
                      Pick one or more photos from this device.
                    </span>
                  </button>
                </div>
                <p className="mt-4 text-center text-[10px] leading-relaxed text-muted">
                  JPG, PNG or WebP up to {formatBytes(appConfig.maxPostImageBytes)} each. You can
                  also drag and drop photos here.
                </p>
              </div>
            ) : (
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink">
                    {images.length}/{appConfig.maxPostImages} selected
                  </span>
                  {images.length < appConfig.maxPostImages && (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={openCamera}
                        disabled={publishing}
                        leftIcon={<Camera className="h-3.5 w-3.5" />}
                      >
                        Camera
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSourceOpen(true)}
                        disabled={publishing}
                        leftIcon={<ImagePlus className="h-3.5 w-3.5" />}
                      >
                        Add
                      </Button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {images.map((image) => (
                    <div
                      key={image.id}
                      className="group relative aspect-square overflow-hidden rounded-xl bg-line/40"
                    >
                      <img
                        src={image.previewUrl}
                        alt={image.file.name}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setEditingId(image.id)}
                        disabled={publishing}
                        aria-label={`Edit ${image.file.name}`}
                        className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-100 transition-all hover:bg-black/20 focus-visible:bg-black/20 focus-visible:outline-none disabled:cursor-not-allowed sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 backdrop-blur">
                          <Pencil className="h-3.5 w-3.5" />
                        </span>
                      </button>
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 pt-6">
                        <p className="truncate text-[9px] font-semibold text-white/80">
                          {image.file.name}
                        </p>
                        {image.status === 'uploading' && (
                          <div className="mt-1 flex items-center gap-1.5">
                            <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                              <div
                                className="h-full rounded-full bg-white transition-all"
                                style={{ width: `${image.progress}%` }}
                              />
                            </div>
                            <span className="text-[9px] font-bold text-white">{image.progress}%</span>
                          </div>
                        )}
                      </div>
                      {image.status === 'uploaded' && (
                        <span className="pointer-events-none absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white shadow-soft">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {image.status === 'uploading' && (
                        <span className="pointer-events-none absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        </span>
                      )}
                      {image.status === 'error' && (
                        <span className="pointer-events-none absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-danger text-white">
                          <AlertCircle className="h-3.5 w-3.5" />
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(image.id)}
                        disabled={publishing}
                        aria-label={`Remove ${image.file.name}`}
                        className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white opacity-100 backdrop-blur transition-opacity hover:bg-black/75 focus-visible:opacity-100 disabled:cursor-not-allowed sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[10px] leading-relaxed text-muted">
                  Tap a photo to rotate or crop it before publishing.
                </p>
              </div>
            )}

            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={handleGalleryChange}
              disabled={publishing}
              aria-label="Choose post images"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={handleCameraFileChange}
              disabled={publishing}
              aria-label="Take a photo with your device camera"
            />
          </div>

          <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
            <div className="flex items-start gap-3">
              {user && <Avatar src={user.avatarUrl} name={user.name} size="sm" className="mt-1" />}
              <div className="flex-1">
                <Textarea
                  {...register('caption')}
                  label="Caption"
                  placeholder="Write something thoughtful… use #hashtags to help people discover your post."
                  rows={5}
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
                disabled={publishing}
              />
              <AudiencePicker
                value={visibility}
                onChange={(next) => setValue('visibility', next, { shouldDirty: true })}
                disabled={publishing}
              />
              <input type="hidden" {...register('visibility')} />
            </div>

            <div className="flex items-center justify-between border-t border-line pt-4">
              <p className="text-[10px] leading-relaxed text-muted">
                Draft stays in this tab until you publish.
              </p>
              <Button
                type="submit"
                loading={publishing}
                disabled={images.length === 0 || publishing}
                leftIcon={<UploadCloud className="h-4 w-4" />}
              >
                Publish post
              </Button>
            </div>
          </form>
        </div>

        <aside className="space-y-4">
          <div className="surface-card p-5">
            <div className="flex items-center gap-2">
              <Clapperboard className="h-4 w-4 text-brand" />
              <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink">
                Publishing a video?
              </h2>
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Reels have their own camera, trimming and cover tools plus upload progress.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-full"
              onClick={() => navigate('/create/reel')}
              disabled={publishing}
              leftIcon={<Clapperboard className="h-3.5 w-3.5" />}
            >
              Create a reel
            </Button>
          </div>

          <div className="surface-card p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-brand" />
              <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink">
                Make it yours
              </h2>
            </div>
            <ul className="mt-3 space-y-2.5 text-[12px] leading-relaxed text-muted">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                Use original images you have the right to share.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                Rotate or crop each photo before you publish.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                Choose who can see your post with the audience setting.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-line bg-surface/60 p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Upload limits</p>
            <dl className="mt-2 space-y-1.5 text-[11px]">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Images per post</dt>
                <dd className="font-semibold text-ink">{appConfig.maxPostImages}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Max file size</dt>
                <dd className="font-semibold text-ink">{formatBytes(appConfig.maxPostImageBytes)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Formats</dt>
                <dd className="font-semibold text-ink">JPG, PNG, WebP</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-3 bottom-[calc(5.6rem+env(safe-area-inset-bottom))] z-30 sm:hidden">
        <div className="glass-strong flex items-center gap-3 rounded-2xl p-2.5 shadow-lift">
          <div className="min-w-0 flex-1 px-1">
            <p className="truncate text-[12px] font-bold text-ink">
              {images.length > 0 ? `${images.length} photo${images.length === 1 ? '' : 's'} ready` : 'Add a photo to begin'}
            </p>
            <p className="mt-0.5 truncate text-[10px] text-muted">
              {publishing ? 'Uploading your post…' : 'Your draft stays here until you publish.'}
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => void onSubmit()}
            loading={publishing}
            disabled={images.length === 0 || publishing}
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
        mode="photo"
        busy={publishing}
      />

      <CameraCapture
        open={cameraOpen}
        mode="photo"
        onClose={() => setCameraOpen(false)}
        onCapture={handleCameraCapture}
        onUseSystemCamera={() => cameraInputRef.current?.click()}
        onChooseGallery={openGallery}
      />

      <ImageEditor
        open={Boolean(editingImage)}
        file={editingImage?.file ?? null}
        onClose={() => setEditingId(null)}
        onApply={applyEdit}
      />
    </div>
  );
}
