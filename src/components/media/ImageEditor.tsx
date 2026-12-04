import { useEffect, useRef, useState } from 'react';
import { Crop, Loader2, RotateCw } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

type Aspect = 'original' | 'square' | 'portrait';

interface ImageEditorProps {
  open: boolean;
  file: File | null;
  onClose: () => void;
  onApply: (file: File) => void;
}

function targetSize(
  width: number,
  height: number,
  aspect: Aspect,
): { width: number; height: number } {
  if (aspect === 'square') {
    const side = Math.min(width, height);
    return { width: side, height: side };
  }
  if (aspect === 'portrait') {
    const ratio = 4 / 5;
    if (width / height > ratio) {
      return { width: Math.round(height * ratio), height };
    }
    return { width, height: Math.round(width / ratio) };
  }
  return { width, height };
}

export function ImageEditor({ open, file, onClose, onApply }: ImageEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState(0);
  const [aspect, setAspect] = useState<Aspect>('original');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (!open || !file) return;
    setImage(null);
    setLoadError(null);
    setApplying(false);
    setRotation(0);
    setAspect('original');

    let cancelled = false;
    const url = URL.createObjectURL(file);
    const next = new Image();
    next.onload = () => {
      if (!cancelled) setImage(next);
    };
    next.onerror = () => {
      if (!cancelled) setLoadError('We could not open this image. Try another one.');
    };
    next.src = url;

    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [open, file]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!image || !canvas) return;

    const rad = (rotation * Math.PI) / 180;
    const rotatedWidth = rotation % 180 === 0 ? image.naturalWidth : image.naturalHeight;
    const rotatedHeight = rotation % 180 === 0 ? image.naturalHeight : image.naturalWidth;

    const rotated = document.createElement('canvas');
    rotated.width = Math.max(1, rotatedWidth);
    rotated.height = Math.max(1, rotatedHeight);
    const rotatedContext = rotated.getContext('2d');
    if (!rotatedContext) return;
    rotatedContext.translate(rotated.width / 2, rotated.height / 2);
    rotatedContext.rotate(rad);
    rotatedContext.drawImage(
      image,
      -image.naturalWidth / 2,
      -image.naturalHeight / 2,
      image.naturalWidth,
      image.naturalHeight,
    );

    const crop = targetSize(rotatedWidth, rotatedHeight, aspect);
    const scale = Math.min(1, 2048 / Math.max(crop.width, crop.height));
    const outputWidth = Math.max(1, Math.round(crop.width * scale));
    const outputHeight = Math.max(1, Math.round(crop.height * scale));

    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.fillStyle = '#000000';
    context.fillRect(0, 0, outputWidth, outputHeight);
    context.drawImage(
      rotated,
      (rotatedWidth - crop.width) / 2,
      (rotatedHeight - crop.height) / 2,
      crop.width,
      crop.height,
      0,
      0,
      outputWidth,
      outputHeight,
    );
  }, [image, rotation, aspect]);

  const apply = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setApplying(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/jpeg', 0.92);
      });
      if (!blob) throw new Error('Could not prepare this image.');
      const base = file?.name.replace(/\.[^.]+$/, '') || 'socialy-photo';
      onApply(new File([blob], `${base}-edited.jpg`, { type: 'image/jpeg' }));
      onClose();
    } catch {
      setLoadError('We could not prepare this image. Try another one.');
    } finally {
      setApplying(false);
    }
  };

  const aspectOptions: Array<{ value: Aspect; label: string }> = [
    { value: 'original', label: 'Original' },
    { value: 'square', label: 'Square' },
    { value: 'portrait', label: '4:5' },
  ];

  return (
    <Modal open={open} onClose={onClose} title="Edit photo" size="lg">
      <div className="space-y-4">
        <div className="flex min-h-[220px] items-center justify-center rounded-2xl bg-[#070b18] p-3">
          {loadError ? (
            <p className="px-6 text-center text-sm text-white/70">{loadError}</p>
          ) : !image ? (
            <Loader2 className="h-7 w-7 animate-spin text-white/70" />
          ) : (
            <canvas
              ref={canvasRef}
              className="max-h-[52vh] w-auto max-w-full rounded-xl"
              aria-label="Photo preview"
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {aspectOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setAspect(option.value)}
                className={cn(
                  'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors',
                  aspect === option.value
                    ? 'border-brand bg-brand/10 text-brand'
                    : 'border-line bg-surface text-muted hover:border-brand/40 hover:text-ink',
                )}
              >
                {option.value !== 'original' && <Crop className="h-3 w-3" />}
                {option.label}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRotation((value) => (value + 90) % 360)}
            leftIcon={<RotateCw className="h-3.5 w-3.5" />}
          >
            Rotate
          </Button>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => void apply()} loading={applying} disabled={!image || Boolean(loadError)}>
            Use photo
          </Button>
        </div>
      </div>
    </Modal>
  );
}
