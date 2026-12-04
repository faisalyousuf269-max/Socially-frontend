let activeVideo: HTMLVideoElement | null = null;
let blockedVideo: HTMLVideoElement | null = null;
let gestureListenersInstalled = false;
let retryScheduled = false;

function pause(video: HTMLVideoElement | null): void {
  if (!video) return;
  try {
    video.pause();
  } catch {
    return;
  }
}

function playMutedFallback(video: HTMLVideoElement): Promise<boolean> {
  if (activeVideo !== video) return Promise.resolve(false);
  video.muted = true;

  try {
    return video.play().then(
      () => {
        if (activeVideo !== video) {
          pause(video);
          return false;
        }
        blockedVideo = video;
        return true;
      },
      () => {
        if (activeVideo === video) activeVideo = null;
        if (blockedVideo === video) blockedVideo = null;
        return false;
      },
    );
  } catch {
    if (activeVideo === video) activeVideo = null;
    if (blockedVideo === video) blockedVideo = null;
    return Promise.resolve(false);
  }
}

function retryBlockedAudio(): void {
  const video = blockedVideo;
  if (!video || video !== activeVideo || video.paused || !video.muted) return;

  video.muted = false;
  try {
    void video.play().then(
      () => {
        if (activeVideo !== video) return;
        if (video.paused) {
          video.muted = true;
          void video.play().catch(() => undefined);
          blockedVideo = video;
          return;
        }
        blockedVideo = null;
      },
      () => {
        if (activeVideo === video) {
          video.muted = true;
          void video.play().catch(() => undefined);
          blockedVideo = video;
        }
      },
    );
  } catch {
    video.muted = true;
  }
}

function installGestureListeners(): void {
  if (gestureListenersInstalled || typeof window === 'undefined') return;
  gestureListenersInstalled = true;

  const retryNow = () => {
    retryBlockedAudio();
  };

  const scheduleRetry = () => {
    if (retryScheduled) return;
    retryScheduled = true;
    window.setTimeout(() => {
      retryScheduled = false;
      retryBlockedAudio();
    }, 0);
  };

  window.addEventListener('pointerdown', retryNow, true);
  window.addEventListener('touchstart', retryNow, { capture: true, passive: true });
  window.addEventListener('touchend', retryNow, { capture: true, passive: true });
  window.addEventListener('keydown', retryNow, true);
  window.addEventListener('touchmove', scheduleRetry, { capture: true, passive: true });
  window.addEventListener('wheel', scheduleRetry, { capture: true, passive: true });
  window.addEventListener('scroll', scheduleRetry, { capture: true, passive: true });
}

export function playReelVideo(video: HTMLVideoElement): Promise<boolean> {
  installGestureListeners();

  if (activeVideo && activeVideo !== video) {
    pause(activeVideo);
    if (blockedVideo === activeVideo) blockedVideo = null;
  }
  if (blockedVideo && blockedVideo !== video) blockedVideo = null;

  activeVideo = video;
  video.muted = false;
  video.volume = 1;

  try {
    return video.play().then(
      () => {
        if (activeVideo !== video) {
          pause(video);
          return false;
        }
        blockedVideo = null;
        return true;
      },
      (error: unknown) => {
        if (activeVideo !== video) return false;
        if ((error as { name?: string } | null)?.name === 'AbortError') {
          activeVideo = null;
          return false;
        }
        return playMutedFallback(video);
      },
    );
  } catch {
    return playMutedFallback(video);
  }
}

export function pauseReelVideo(video: HTMLVideoElement | null): void {
  if (!video) return;
  pause(video);
  if (activeVideo === video) activeVideo = null;
  if (blockedVideo === video) blockedVideo = null;
}

export function releaseReelVideo(video: HTMLVideoElement | null): void {
  pauseReelVideo(video);
}

export function stopActiveReelVideo(): void {
  pause(activeVideo);
  activeVideo = null;
  blockedVideo = null;
}
