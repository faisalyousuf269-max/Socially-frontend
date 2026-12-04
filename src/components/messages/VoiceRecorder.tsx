import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Mic, RotateCcw, Send, Square, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { VoiceMessageBubble } from '@/components/messages/VoiceMessageBubble';
import { getErrorMessage } from '@/utils/api-error';
import { formatDuration } from '@/utils/format';
import { defaultAudioMimeType } from '@/utils/media';
import { cn } from '@/utils/cn';

type RecorderStatus =
  | 'requesting'
  | 'recording'
  | 'finalizing'
  | 'preview'
  | 'sending'
  | 'error';

interface VoiceRecorderProps {
  onCancel: () => void;
  onSend: (blob: Blob, durationSeconds: number) => Promise<void>;
  maxSeconds?: number;
}

const MAX_VOICE_SECONDS = 5 * 60;
const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/ogg',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/aac',
];

function supportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  if (typeof MediaRecorder.isTypeSupported !== 'function') return '';
  return PREFERRED_MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? '';
}

function microphoneErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      return 'Microphone permission was denied. Allow microphone access in your browser settings and try again.';
    }
    if (error.name === 'NotFoundError') {
      return 'No microphone was found. Connect a microphone and try again.';
    }
    if (error.name === 'NotReadableError') {
      return 'Your microphone is busy in another app. Close it and try again.';
    }
  }
  return 'Could not start recording. Check your microphone and try again.';
}

export function VoiceRecorder({
  onCancel,
  onSend,
  maxSeconds = MAX_VOICE_SECONDS,
}: VoiceRecorderProps) {
  const [status, setStatus] = useState<RecorderStatus>('requesting');
  const [elapsed, setElapsed] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const startSessionRef = useRef(0);
  const startedAtRef = useRef(0);
  const durationRef = useRef(0);
  const blobRef = useRef<Blob | null>(null);
  const timerRef = useRef<number | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const cancelledRef = useRef(false);
  const mountedRef = useRef(true);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopStream = useCallback(() => {
    const stream = streamRef.current;
    if (!stream) return;
    stream.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const releasePreviewUrl = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    const session = ++startSessionRef.current;
    cancelledRef.current = false;
    setError(null);
    setPreviewUrl(null);
    setElapsed(0);
    durationRef.current = 0;
    blobRef.current = null;
    releasePreviewUrl();

    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof window.MediaRecorder === 'undefined'
    ) {
      setStatus('error');
      setError('Voice recording is not supported in this browser.');
      return;
    }

    setStatus('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (session !== startSessionRef.current || cancelledRef.current || !mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;

      const mimeType = supportedMimeType();
      const chunks: Blob[] = [];
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      } catch (recorderError) {
        // Safari and some Android WebViews advertise a type they then reject.
        if (!mimeType) throw recorderError;
        recorder = new MediaRecorder(stream);
      }
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };

      recorder.onerror = () => {
        clearTimer();
        stopStream();
        if (session !== startSessionRef.current || !mountedRef.current || cancelledRef.current) {
          return;
        }
        startSessionRef.current += 1;
        setStatus('error');
        setError('Recording stopped unexpectedly. Check your microphone and try again.');
      };

      recorder.onstop = () => {
        clearTimer();
        stopStream();
        if (session !== startSessionRef.current || cancelledRef.current || !mountedRef.current) {
          return;
        }

        const duration = Math.max(0.1, (Date.now() - startedAtRef.current) / 1000);
        const type =
          recorder.mimeType ||
          mimeType ||
          chunks.find((chunk) => chunk.type)?.type ||
          defaultAudioMimeType();
        const blob = new Blob(chunks, { type });
        if (blob.size === 0) {
          blobRef.current = null;
          durationRef.current = 0;
          setStatus('error');
          setError('No audio was captured. Check your microphone and try again.');
          return;
        }

        blobRef.current = blob;
        durationRef.current = duration;

        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        setPreviewUrl(url);
        setElapsed(duration);
        setStatus('preview');
      };

      startedAtRef.current = Date.now();
      recorder.start(1000);
      setStatus('recording');

      timerRef.current = window.setInterval(() => {
        const seconds = (Date.now() - startedAtRef.current) / 1000;
        if (mountedRef.current) setElapsed(seconds);
        if (seconds >= maxSeconds && recorder.state === 'recording') {
          setStatus('finalizing');
          recorder.stop();
        }
      }, 200);
    } catch (caught) {
      clearTimer();
      stopStream();
      if (session !== startSessionRef.current || !mountedRef.current) return;
      setStatus('error');
      setError(microphoneErrorMessage(caught));
    }
  }, [clearTimer, maxSeconds, releasePreviewUrl, stopStream]);

  useEffect(() => {
    mountedRef.current = true;
    void startRecording();
    return () => {
      mountedRef.current = false;
      cancelledRef.current = true;
      startSessionRef.current += 1;
      clearTimer();
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      stopStream();
      releasePreviewUrl();
    };
  }, [clearTimer, releasePreviewUrl, startRecording, stopStream]);

  const cancel = () => {
    cancelledRef.current = true;
    startSessionRef.current += 1;
    clearTimer();
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    stopStream();
    releasePreviewUrl();
    onCancel();
  };

  const stop = () => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    setStatus('finalizing');
    recorder.stop();
  };

  const send = async () => {
    const blob = blobRef.current;
    if (!blob || status === 'sending') return;
    setStatus('sending');
    setError(null);
    try {
      await onSend(blob, durationRef.current);
      releasePreviewUrl();
      onCancel();
    } catch (caught) {
      setStatus('preview');
      setError(getErrorMessage(caught));
    }
  };

  const busy = status === 'requesting' || status === 'finalizing';
  const previewAudio =
    previewUrl && elapsed > 0
      ? {
          url: previewUrl,
          publicId: null,
          duration: elapsed,
          format: null,
          bytes: blobRef.current?.size ?? null,
        }
      : null;

  return (
    <div className="rounded-2xl border border-line bg-surface p-3 shadow-soft">
      {busy && (
        <div className="flex items-center gap-2.5 py-1 text-sm font-semibold text-ink">
          <Loader2 className="h-4 w-4 animate-spin text-brand" />
          <span>{status === 'requesting' ? 'Waiting for microphone…' : 'Finishing recording…'}</span>
        </div>
      )}

      {status === 'recording' && (
        <div className="flex items-center gap-3 py-0.5">
          <span className="relative flex h-3 w-3 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger/60" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-danger" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-danger">Recording voice message</p>
            <div className="mt-1 flex items-end gap-[3px]" aria-hidden="true">
              {Array.from({ length: 28 }).map((_, index) => (
                <span
                  key={index}
                  className={cn(
                    'w-[3px] rounded-full bg-brand/55 transition-all',
                    index % 3 === 0 ? 'h-4' : index % 2 === 0 ? 'h-2.5' : 'h-1.5',
                  )}
                />
              ))}
            </div>
          </div>
          <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-ink">
            {formatDuration(elapsed)}
          </span>
        </div>
      )}

      {previewAudio && (status === 'preview' || status === 'sending') && (
        <div className="space-y-2">
          <VoiceMessageBubble audio={previewAudio} mine={false} />
          <p className="text-[10px] font-medium text-muted">
            Preview your recording, then send it when you are ready.
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="flex items-start gap-2 py-0.5">
          <Mic className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <p className="text-xs font-semibold leading-relaxed text-danger">
            {error ?? 'Voice recording failed.'}
          </p>
        </div>
      )}

      {error && status !== 'error' && (
        <p className="mt-2 text-[11px] font-semibold text-danger">{error}</p>
      )}

      <div className="mt-2.5 flex flex-wrap items-center justify-end gap-2">
        {status === 'recording' && (
          <>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={cancel}
              leftIcon={<X className="h-3.5 w-3.5" />}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={stop}
              leftIcon={<Square className="h-3.5 w-3.5 fill-current" />}
            >
              Stop
            </Button>
          </>
        )}

        {(status === 'preview' || status === 'sending') && (
          <>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={cancel}
              disabled={status === 'sending'}
              leftIcon={<X className="h-3.5 w-3.5" />}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              loading={status === 'sending'}
              onClick={() => void send()}
              leftIcon={<Send className="h-3.5 w-3.5" />}
            >
              Send
            </Button>
          </>
        )}

        {status === 'error' && (
          <>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={cancel}
              leftIcon={<X className="h-3.5 w-3.5" />}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void startRecording()}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Try again
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
