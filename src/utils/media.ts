import { appConfig } from '@/config/env';

const METADATA_TIMEOUT_MS = 15000;

export function baseMimeType(value: string): string {
  return value.split(';')[0]?.trim().toLowerCase() ?? '';
}

export function isAcceptedImage(file: File): boolean {
  return appConfig.acceptedImageTypes.includes(baseMimeType(file.type));
}

export function isAcceptedVideo(file: File): boolean {
  return appConfig.acceptedVideoTypes.includes(baseMimeType(file.type));
}

export function extensionForMime(mime: string): string {
  const base = baseMimeType(mime);
  if (base.includes('mp4')) return 'mp4';
  if (base.includes('quicktime')) return 'mov';
  if (base.includes('webm')) return 'webm';
  if (base.includes('png')) return 'png';
  if (base.includes('webp')) return 'webp';
  return 'jpg';
}

const AUDIO_EXTENSIONS: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/m4a': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/wave': 'wav',
  'audio/x-wav': 'wav',
  'audio/3gpp': '3gp',
};

export function defaultAudioMimeType(): string {
  if (typeof navigator !== 'undefined' && /iPad|iPhone|iPod/i.test(navigator.userAgent)) {
    return 'audio/mp4';
  }
  return 'audio/webm';
}

export function normalizeAudioMimeType(mime: string): string {
  const base = baseMimeType(mime);
  return base.startsWith('audio/') ? base : defaultAudioMimeType();
}

export function audioExtensionForMime(mime: string): string {
  return AUDIO_EXTENSIONS[normalizeAudioMimeType(mime)] ?? 'webm';
}

/**
 * Cloudinary stores audio as a video resource. Delivering an MP3 derivative is
 * the most reliable format across Chrome, Safari and installed mobile PWAs.
 */
export function cloudinaryAudioPlaybackUrl(url: string): string {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    if (!/(^|\.)cloudinary\.com$/i.test(parsed.hostname)) return url;
    if (
      !parsed.pathname.includes('/video/upload/') &&
      !parsed.pathname.includes('/audio/upload/')
    ) {
      return url;
    }

    const slash = parsed.pathname.lastIndexOf('/');
    const dot = parsed.pathname.lastIndexOf('.');
    parsed.pathname =
      dot > slash ? `${parsed.pathname.slice(0, dot)}.mp3` : `${parsed.pathname}.mp3`;
    return parsed.toString();
  } catch {
    return url;
  }
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${remainder.toString().padStart(2, '0')}`;
}

export function readVideoDuration(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.muted = true;
    probe.playsInline = true;

    let settled = false;
    let timer = 0;

    const cleanup = () => {
      window.clearTimeout(timer);
      probe.onloadedmetadata = null;
      probe.ondurationchange = null;
      probe.onerror = null;
      probe.removeAttribute('src');
      probe.load();
    };

    const finish = (value: number) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };

    const fail = (message: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(message));
    };

    const accept = (value: number): boolean => {
      if (Number.isFinite(value) && value > 0) {
        finish(value);
        return true;
      }
      return false;
    };

    timer = window.setTimeout(
      () => fail('Timed out while reading this video’s duration.'),
      METADATA_TIMEOUT_MS,
    );

    probe.onloadedmetadata = () => {
      if (accept(probe.duration)) return;
      probe.currentTime = Number.MAX_SAFE_INTEGER;
    };
    probe.ondurationchange = () => {
      accept(probe.duration);
    };
    probe.onerror = () => fail('We could not read this video. Try another file.');

    probe.src = url;
    probe.load();
  });
}

function trimNumber(value: number): string {
  return Number(value.toFixed(2)).toString();
}

export function applyVideoTrim(
  url: string,
  start: number,
  end: number,
  duration?: number | null,
): string {
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return url;
  if (start <= 0.05 && (end <= 0 || (duration != null && end >= duration - 0.05))) return url;

  const params: string[] = [];
  if (start > 0.05) params.push(`so_${trimNumber(start)}`);
  if (end > start && (duration == null || end < duration - 0.05)) {
    params.push(`eo_${trimNumber(end)}`);
  }
  if (params.length === 0) return url;

  const marker = '/video/upload/';
  const index = url.indexOf(marker);
  if (index === -1) return url;

  const prefix = url.slice(0, index + marker.length);
  const suffix = url.slice(index + marker.length);
  return `${prefix}${params.join(',')}/${suffix}`;
}

export function supportsInAppCamera(mode: 'photo' | 'video'): boolean {
  if (typeof window === 'undefined' || !window.isSecureContext) return false;
  if (!navigator.mediaDevices?.getUserMedia) return false;
  if (mode === 'video' && typeof window.MediaRecorder === 'undefined') return false;
  return true;
}

export function chooseRecorderMimeType(): string | undefined {
  if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') return undefined;
  const candidates = [
    'video/mp4;codecs=h264,aac',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  if (typeof window.MediaRecorder.isTypeSupported !== 'function') return undefined;
  return candidates.find((type) => window.MediaRecorder.isTypeSupported(type));
}

function waitForSeek(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeEventListener('seeked', finish);
      resolve();
    };
    const timer = window.setTimeout(finish, 1500);
    video.addEventListener('seeked', finish, { once: true });
    try {
      const duration = Number.isFinite(video.duration) ? video.duration : time;
      video.currentTime = Math.max(0, Math.min(time, Math.max(0, duration - 0.05)));
    } catch {
      finish();
    }
  });
}

export async function captureVideoFrame(video: HTMLVideoElement, time: number): Promise<File> {
  if (!video.videoWidth || !video.videoHeight) {
    throw new Error('The video is still loading. Try again in a moment.');
  }

  if (Number.isFinite(time) && Math.abs(video.currentTime - time) > 0.05) {
    video.pause();
    await waitForSeek(video, time);
  }

  const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
  const width = Math.max(1, Math.round(video.videoWidth * scale));
  const height = Math.max(1, Math.round(video.videoHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser could not create the cover image.');
  context.drawImage(video, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', 0.9);
  });
  if (!blob) throw new Error('Your browser could not create the cover image.');
  return new File([blob], `socialy-cover-${Date.now()}.jpg`, { type: 'image/jpeg' });
}
