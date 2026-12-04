type RingKind = 'incoming' | 'outgoing';

type AudioContextConstructor = typeof AudioContext;

/**
 * Synthesized ringtone/ringback. No audio asset is required, and playback is
 * best-effort: iOS and Chrome can keep an AudioContext suspended until a user
 * gesture, so a blocked ringtone is silently skipped instead of breaking calls.
 */
class CallRingtone {
  private context: AudioContext | null = null;
  private interval: ReturnType<typeof setInterval> | null = null;
  private kind: RingKind | null = null;

  start(kind: RingKind): void {
    if (this.kind === kind) return;
    this.stop();
    const context = this.ensureContext();
    if (!context) return;

    this.kind = kind;
    if (context.state === 'suspended') {
      // Mobile browsers can keep AudioContext suspended until a gesture. Resume
      // on the first tap so the ringtone can still play where permitted.
      const resume = () => {
        if (this.kind !== kind) return;
        void context
          .resume()
          .then(() => {
            if (this.kind === kind) this.playPulse(context, kind);
          })
          .catch(() => undefined);
      };
      window.addEventListener('pointerdown', resume, { once: true });
      window.addEventListener('keydown', resume, { once: true });
    }
    void context.resume().catch(() => undefined);
    this.playPulse(context, kind);
    this.interval = setInterval(
      () => {
        if (this.context) this.playPulse(this.context, kind);
      },
      kind === 'incoming' ? 1800 : 3000,
    );
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.kind = null;
  }

  dispose(): void {
    this.stop();
    if (this.context) {
      void this.context.close().catch(() => undefined);
      this.context = null;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.context) return this.context;
    const Constructor: AudioContextConstructor | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
    if (!Constructor) return null;
    try {
      this.context = new Constructor();
      return this.context;
    } catch {
      return null;
    }
  }

  private playPulse(context: AudioContext, kind: RingKind): void {
    if (context.state === 'suspended') {
      void context.resume().catch(() => undefined);
      if (context.state === 'suspended') return;
    }

    const now = context.currentTime;
    const tone = (frequency: number, start: number, duration: number, volume: number) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(volume, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now + start);
      oscillator.stop(now + start + duration + 0.02);
    };

    if (kind === 'incoming') {
      tone(880, 0, 0.28, 0.055);
      tone(660, 0.32, 0.28, 0.055);
    } else {
      tone(440, 0, 0.75, 0.03);
    }
  }
}

export const callRingtone = new CallRingtone();
