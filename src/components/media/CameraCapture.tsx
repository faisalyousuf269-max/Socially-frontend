import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Loader2,
  RefreshCw,
  SwitchCamera,
  Video,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { chooseRecorderMimeType, extensionForMime, formatDuration } from '@/utils/media';
import { cn } from '@/utils/cn';

type CameraStatus = 'starting' | 'ready' | 'recording' | 'recorded' | 'error';

interface CameraCaptureProps {
  open: boolean;
  mode: 'photo' | 'video';
  maxDuration?: number;
  onClose: () => void;
  onCapture: (file: File) => void;
  onUseSystemCamera?: () => void;
  onChooseGallery?: () => void;
}

function isPermissionError(error: unknown): boolean {
  const name = (error as { name?: string } | null)?.name;
  return name === 'NotAllowedError' || name === 'SecurityError';
}

function describeCameraError(error: unknown): string {
  const name = (error as { name?: string } | null)?.name;
  if (name === 'NotAllowedError') {
    return 'Camera access was denied. Allow camera and microphone access in your browser settings, then try again.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No camera was found on this device. You can still choose a file from your gallery.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Another app is already using your camera. Close it, then try again.';
  }
  if (name === 'OverconstrainedError') {
    return 'This camera does not support the requested settings. Try the front or back camera.';
  }
  return 'We could not start your camera. Check permissions and try again.';
}

async function openCameraStream(
  facingMode: 'user' | 'environment',
  mode: 'photo' | 'video',
): Promise<{ stream: MediaStream; silent: boolean }> {
  const videoSettings: MediaTrackConstraints = {
    facingMode: { ideal: facingMode },
    width: { ideal: 1920 },
    height: { ideal: 1080 },
  };
  const attempts: Array<{ constraints: MediaStreamConstraints; silent: boolean }> = [
    { constraints: { video: videoSettings, audio: mode === 'video' }, silent: false },
    { constraints: { video: true, audio: mode === 'video' }, silent: false },
  ];
  if (mode === 'video') {
    attempts.push(
      { constraints: { video: videoSettings, audio: false }, silent: true },
      { constraints: { video: true, audio: false }, silent: true },
    );
  }

  let lastError: unknown = null;
  for (const attempt of attempts) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(attempt.constraints);
      return { stream, silent: attempt.silent };
    } catch (error) {
      lastError = error;
      if (isPermissionError(error)) throw error;
    }
  }
  throw lastError ?? new Error('Camera unavailable');
}

function revoke(url: string | null | undefined) {
  if (url) URL.revokeObjectURL(url);
}

export function CameraCapture({
  open,
  mode,
  maxDuration = 90,
  onClose,
  onCapture,
  onUseSystemCamera,
  onChooseGallery,
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const recordedUrlRef = useRef<string | null>(null);
  const startedAtRef = useRef(0);

  const [facing, setFacing] = useState<'user' | 'environment'>('environment');
  const [session, setSession] = useState(0);
  const [status, setStatus] = useState<CameraStatus>('starting');
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [recordedFile, setRecordedFile] = useState<File | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [silent, setSilent] = useState(false);

  const stopStream = useCallback(() => {
    const stream = streamRef.current;
    streamRef.current = null;
    stream?.getTracks().forEach((track) => track.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const stopRecording = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }, []);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setStatus('starting');
    setError(null);
    setElapsed(0);
    setSilent(false);
    setRecordedFile(null);
    setRecordedUrl((current) => {
      revoke(current);
      recordedUrlRef.current = null;
      return null;
    });

    const start = async () => {
      try {
        const { stream, silent: withoutAudio } = await openCameraStream(facing, mode);
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        setSilent(withoutAudio);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
        if (!cancelled) setStatus('ready');
      } catch (cameraError) {
        if (cancelled) return;
        setError(describeCameraError(cameraError));
        setStatus('error');
      }
    };

    void start();

    return () => {
      cancelled = true;
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        recorder.ondataavailable = null;
        if (recorder.state !== 'inactive') recorder.stop();
        recorderRef.current = null;
      }
      revoke(recordedUrlRef.current);
      recordedUrlRef.current = null;
      stopStream();
    };
  }, [open, facing, mode, session, stopStream]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      revoke(recordedUrlRef.current);
      recordedUrlRef.current = null;
    };
  }, []);

  const closeAndSystemCamera = () => {
    onClose();
    onUseSystemCamera?.();
  };

  const closeAndChooseGallery = () => {
    onClose();
    onChooseGallery?.();
  };

  const capturePhoto = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setError('The camera is still starting. Try again in a moment.');
      return;
    }

    const scale = Math.min(1, 2400 / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      setError('Your browser could not capture this photo.');
      return;
    }
    if (facing === 'user') {
      context.translate(width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', 0.92);
    });
    if (!blob) {
      setError('Your browser could not capture this photo.');
      return;
    }

    onCapture(new File([blob], `socialy-photo-${Date.now()}.jpg`, { type: 'image/jpeg' }));
    onClose();
  };

  const startRecording = () => {
    const stream = streamRef.current;
    if (!stream) {
      setError('The camera is still starting. Try again in a moment.');
      return;
    }
    if (typeof window.MediaRecorder === 'undefined') {
      setError('This browser cannot record video here. Use your device camera instead.');
      setStatus('error');
      return;
    }

    const mimeType = chooseRecorderMimeType();
    let recorder: MediaRecorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_500_000 })
        : new MediaRecorder(stream);
    } catch {
      setError('This browser cannot record this camera stream. Use your device camera instead.');
      setStatus('error');
      return;
    }

    chunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      const type = (recorder.mimeType || mimeType || 'video/webm').split(';')[0]?.trim() || 'video/webm';
      const blob = new Blob(chunksRef.current, { type });
      chunksRef.current = [];
      if (blob.size === 0) {
        setError('The recording was empty. Try recording again.');
        setStatus('error');
        return;
      }
      const file = new File(
        [blob],
        `socialy-video-${Date.now()}.${extensionForMime(type)}`,
        { type },
      );
      const url = URL.createObjectURL(blob);
      recordedUrlRef.current = url;
      setRecordedFile(file);
      setRecordedUrl(url);
      setStatus('recorded');
      stopStream();
    };

    recorderRef.current = recorder;
    startedAtRef.current = performance.now();
    setElapsed(0);
    setError(null);
    setStatus('recording');
    recorder.start(1000);

    timerRef.current = window.setInterval(() => {
      const seconds = (performance.now() - startedAtRef.current) / 1000;
      setElapsed(seconds);
      if (seconds >= maxDuration) stopRecording();
    }, 200);
  };

  const retake = () => {
    setRecordedFile(null);
    setRecordedUrl((current) => {
      revoke(current);
      recordedUrlRef.current = null;
      return null;
    });
    setSession((value) => value + 1);
  };

  const useRecording = () => {
    if (!recordedFile) return;
    onCapture(recordedFile);
    onClose();
  };

  if (!open) return null;

  const isPhoto = mode === 'photo';
  const mirrored = isPhoto && facing === 'user';

  return createPortal(
    <div className="fixed inset-0 z-[95] flex flex-col bg-black text-white">
      <header className="flex items-center justify-between gap-3 px-4 pb-3 pt-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close camera"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur transition hover:bg-white/20"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="text-center">
          <p className="text-sm font-bold">{isPhoto ? 'Camera' : 'Record a reel'}</p>
          {!isPhoto && (
            <p className="text-[10px] font-medium text-white/60">
              Up to {formatDuration(maxDuration)}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setFacing((value) => (value === 'environment' ? 'user' : 'environment'))}
          disabled={status === 'recording' || status === 'recorded'}
          aria-label="Switch camera"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <SwitchCamera className="h-5 w-5" />
        </button>
      </header>

      {silent && status !== 'error' && (
        <p className="mx-4 mb-2 rounded-xl bg-amber-400/15 px-3 py-2 text-center text-[11px] font-semibold text-amber-200">
          Microphone unavailable. Recording without sound.
        </p>
      )}

      <div className="relative flex-1 overflow-hidden">
        {status === 'error' ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10">
              <Camera className="h-7 w-7" />
            </span>
            <div>
              <p className="text-sm font-bold">Camera unavailable</p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-white/60">{error}</p>
            </div>
            <div className="flex w-full max-w-xs flex-col gap-2">
              {onUseSystemCamera && (
                <Button variant="outline" fullWidth onClick={closeAndSystemCamera}>
                  Use device camera
                </Button>
              )}
              <Button
                variant="ghost"
                fullWidth
                onClick={closeAndChooseGallery}
                className="text-white hover:bg-white/10"
              >
                Choose from gallery
              </Button>
            </div>
          </div>
        ) : status === 'recorded' && recordedUrl ? (
          <video
            src={recordedUrl}
            controls
            autoPlay
            playsInline
            className="h-full w-full object-contain"
          />
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full object-cover"
              style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
            />
            {status === 'starting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/50">
                <Loader2 className="h-7 w-7 animate-spin" />
                <p className="text-xs font-semibold text-white/70">Starting camera…</p>
              </div>
            )}
            {status === 'recording' && (
              <div className="absolute left-1/2 top-4 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 backdrop-blur">
                <span className="h-2 w-2 animate-pulse rounded-full bg-danger" />
                <span className="text-[11px] font-bold">{formatDuration(elapsed)}</span>
              </div>
            )}
            {isPhoto && status === 'ready' && (
              <div className="pointer-events-none absolute inset-6 rounded-2xl border border-white/20" />
            )}
          </>
        )}
      </div>

      {status !== 'error' && (
        <div className="flex items-center justify-center px-6 pb-8 pt-5">
          {status === 'recorded' ? (
            <div className="flex w-full max-w-sm items-center justify-center gap-3">
              <Button
                variant="outline"
                onClick={retake}
                leftIcon={<RefreshCw className="h-4 w-4" />}
                className="flex-1 border-white/20 bg-white/10 text-white hover:bg-white/20"
              >
                Retake
              </Button>
              <Button onClick={useRecording} leftIcon={<Video className="h-4 w-4" />} className="flex-1">
                Use video
              </Button>
            </div>
          ) : isPhoto ? (
            <button
              type="button"
              onClick={() => void capturePhoto()}
              disabled={status !== 'ready'}
              aria-label="Take photo"
              className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white/80 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="h-14 w-14 rounded-full bg-white" />
            </button>
          ) : (
            <button
              type="button"
              onClick={status === 'recording' ? stopRecording : startRecording}
              disabled={status !== 'ready' && status !== 'recording'}
              aria-label={status === 'recording' ? 'Stop recording' : 'Start recording'}
              className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white/80 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span
                className={cn(
                  'bg-danger transition-all',
                  status === 'recording' ? 'h-7 w-7 rounded-md' : 'h-14 w-14 rounded-full',
                )}
              />
            </button>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}
