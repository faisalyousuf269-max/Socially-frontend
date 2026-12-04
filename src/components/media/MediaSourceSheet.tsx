import { Camera, Images } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/utils/cn';

interface MediaSourceSheetProps {
  open: boolean;
  onClose: () => void;
  onCamera: () => void;
  onGallery: () => void;
  mode: 'photo' | 'video';
  busy?: boolean;
}

export function MediaSourceSheet({
  open,
  onClose,
  onCamera,
  onGallery,
  mode,
  busy = false,
}: MediaSourceSheetProps) {
  const isPhoto = mode === 'photo';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isPhoto ? 'Add a photo' : 'Add a video'}
      description={
        isPhoto
          ? 'Take a new photo now or choose one from your gallery.'
          : 'Record a new video now or choose one from your gallery.'
      }
      size="sm"
    >
      <div className="grid gap-3">
        <button
          type="button"
          onClick={onCamera}
          disabled={busy}
          className="group flex items-center gap-4 rounded-2xl border border-line bg-canvas/50 p-4 text-left transition-colors hover:border-brand/50 hover:bg-brand/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
            <Camera className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-bold text-ink">
              {isPhoto ? 'Take a photo' : 'Record a video'}
            </span>
            <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
              {isPhoto
                ? 'Open the camera and capture a new moment.'
                : 'Use your camera and microphone to record a new reel.'}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onGallery}
          disabled={busy}
          className={cn(
            'group flex items-center gap-4 rounded-2xl border border-line bg-canvas/50 p-4 text-left transition-colors',
            'hover:border-brand/50 hover:bg-brand/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60',
          )}
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
            <Images className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-bold text-ink">
              {isPhoto ? 'Choose from gallery' : 'Choose from gallery'}
            </span>
            <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
              {isPhoto
                ? 'Pick one or more photos from this device.'
                : 'Pick a video that is already on this device.'}
            </span>
          </span>
        </button>
      </div>
    </Modal>
  );
}
