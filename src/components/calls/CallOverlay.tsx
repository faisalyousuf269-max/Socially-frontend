import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Loader2,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  SwitchCamera,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { useCallStore } from '@/store/call.store';
import { formatDuration } from '@/utils/format';
import { cn } from '@/utils/cn';
import type { CallSession } from '@/types/call';

function peerFor(call: CallSession) {
  return call.direction === 'outgoing' ? call.callee : call.caller;
}

function statusLabel(call: CallSession, phase: string, calleeOnline?: boolean): string {
  const kind = call.type === 'video' ? 'video call' : 'audio call';
  switch (phase) {
    case 'incoming':
      return `Incoming ${kind}`;
    case 'outgoing':
      return calleeOnline ? 'Ringing…' : 'Calling…';
    case 'connecting':
      return 'Connecting…';
    case 'active':
      return 'In call';
    case 'ended':
      if (call.outcome === 'completed') return 'Call ended';
      if (call.outcome === 'interrupted') return 'Connection lost';
      if (call.outcome === 'declined') {
        return call.direction === 'outgoing' ? 'Call declined' : 'You declined the call';
      }
      if (call.outcome === 'cancelled') {
        return call.direction === 'outgoing' ? 'Call cancelled' : 'Missed call';
      }
      if (call.outcome === 'missed') {
        return call.direction === 'outgoing' ? 'No answer' : 'Missed call';
      }
      return 'Call ended';
    default:
      return '';
  }
}

function canSelectOutput(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof HTMLMediaElement !== 'undefined' &&
    'setSinkId' in HTMLMediaElement.prototype
  );
}

function AudioOutputControl() {
  const outputDeviceId = useCallStore((state) => state.outputDeviceId);
  const setOutputDevice = useCallStore((state) => state.setOutputDevice);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const supported = canSelectOutput();

  useEffect(() => {
    if (!supported) return;
    let active = true;
    navigator.mediaDevices
      ?.enumerateDevices()
      .then((list) => {
        if (active) setDevices(list.filter((device) => device.kind === 'audiooutput'));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [supported]);

  if (!supported) return null;

  return (
    <label className="flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[11px] font-semibold text-white/80">
      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="sr-only">Audio output</span>
      <select
        value={outputDeviceId}
        onChange={(event) => setOutputDevice(event.target.value)}
        className="max-w-[120px] bg-transparent text-[11px] text-white outline-none [&>option]:text-ink"
      >
        <option value="">Speaker</option>
        {devices.map((device, index) => (
          <option key={device.deviceId || index} value={device.deviceId}>
            {device.label || `Audio output ${index + 1}`}
          </option>
        ))}
      </select>
    </label>
  );
}

function RemoteMedia({
  stream,
  showVideo,
  muted,
  outputDeviceId,
}: {
  stream: MediaStream | null;
  showVideo: boolean;
  muted: boolean;
  outputDeviceId: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.srcObject = stream;
    if (!stream) return;
    element
      .play()
      .then(() => setBlocked(false))
      .catch(() => setBlocked(true));
  }, [stream]);

  useEffect(() => {
    const element = ref.current as (HTMLVideoElement & { setSinkId?: (id: string) => Promise<void> }) | null;
    if (!element || !outputDeviceId || !element.setSinkId) return;
    void element.setSinkId(outputDeviceId).catch(() => undefined);
  }, [outputDeviceId, stream]);

  return (
    <>
      <video
        ref={ref}
        autoPlay
        playsInline
        muted={muted}
        aria-label="Remote call audio and video"
        className={showVideo ? 'h-full w-full object-cover' : 'sr-only'}
      />
      {blocked && !muted && (
        <button
          type="button"
          onClick={() => {
            void ref.current?.play().then(() => setBlocked(false)).catch(() => undefined);
          }}
          className="absolute inset-x-0 top-20 mx-auto w-fit rounded-full bg-white/15 px-4 py-2 text-xs font-semibold backdrop-blur"
        >
          Tap to enable call audio
        </button>
      )}
    </>
  );
}

function LocalPreview({ stream, hidden }: { stream: MediaStream | null; hidden: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted
      aria-label="Your camera"
      className={cn(
        'h-full w-full rounded-2xl object-cover shadow-lift transition-opacity',
        hidden && 'opacity-0',
      )}
    />
  );
}

function ControlButton({
  label,
  onClick,
  active = false,
  danger = false,
  accept = false,
  disabled = false,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
  accept?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        'flex h-12 w-12 items-center justify-center rounded-full transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:h-14 sm:w-14',
        danger
          ? 'bg-[#9f3434] text-white hover:bg-[#8a2b2b]'
          : accept
            ? 'bg-[#2f7d5b] text-white hover:bg-[#358c66]'
            : active
              ? 'brand-gradient text-[#1a140b]'
              : 'bg-white/12 text-white backdrop-blur-xl hover:bg-white/20',
      )}
    >
      {children}
    </button>
  );
}

export function CallOverlay() {
  const phase = useCallStore((state) => state.phase);
  const call = useCallStore((state) => state.call);
  const localStream = useCallStore((state) => state.localStream);
  const remoteStream = useCallStore((state) => state.remoteStream);
  const muted = useCallStore((state) => state.muted);
  const cameraOff = useCallStore((state) => state.cameraOff);
  const facingMode = useCallStore((state) => state.facingMode);
  const switchingCamera = useCallStore((state) => state.switchingCamera);
  const speakerMuted = useCallStore((state) => state.speakerMuted);
  const outputDeviceId = useCallStore((state) => state.outputDeviceId);
  const durationSeconds = useCallStore((state) => state.durationSeconds);
  const connectionState = useCallStore((state) => state.connectionState);
  const isEnding = useCallStore((state) => state.isEnding);
  const acceptCall = useCallStore((state) => state.acceptCall);
  const declineCall = useCallStore((state) => state.declineCall);
  const endCall = useCallStore((state) => state.endCall);
  const toggleMute = useCallStore((state) => state.toggleMute);
  const toggleCamera = useCallStore((state) => state.toggleCamera);
  const switchCamera = useCallStore((state) => state.switchCamera);
  const toggleSpeaker = useCallStore((state) => state.toggleSpeaker);

  useEffect(() => {
    if (phase === 'idle') return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [phase]);

  if (phase === 'idle' || typeof document === 'undefined') return null;

  const peer = call ? peerFor(call) : null;
  const isVideo = call?.type === 'video';
  const showVideoSurface =
    isVideo && Boolean(localStream) && ['connecting', 'active'].includes(phase);
  const connectionIssue =
    phase === 'active' && connectionState !== 'connected' && connectionState !== 'closed';
  const status =
    phase === 'preparing'
      ? call
        ? 'Preparing call…'
        : 'Preparing audio and video…'
      : call
        ? statusLabel(call, phase, call.calleeOnline)
        : '';

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={peer ? `Call with ${peer.name}` : 'SOCIALY call'}
      className="fixed inset-0 z-[140] overflow-hidden bg-[#101319] text-white"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_8%,rgba(214,183,122,0.2),transparent_36%),radial-gradient(circle_at_82%_16%,rgba(85,214,194,0.1),transparent_34%),linear-gradient(160deg,#171d25_0%,#12171e_58%,#101319_100%)]" />

      {showVideoSurface && (
        <div className="absolute inset-0">
          <RemoteMedia
            stream={remoteStream}
            showVideo={Boolean(remoteStream)}
            muted={speakerMuted}
            outputDeviceId={outputDeviceId}
          />
          {!remoteStream && (
            <div className="absolute inset-0 bg-[linear-gradient(160deg,#171d25,#101319)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/65" />
        </div>
      )}

      {!showVideoSurface && call && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Avatar
            src={peer?.avatarUrl}
            name={peer?.name ?? 'SOCIALY'}
            size="2xl"
            className="shadow-[0_24px_80px_rgb(0_0_0/0.55)]"
          />
        </div>
      )}

      <div className="relative flex h-full flex-col">
        <header className="flex items-start justify-between gap-3 px-5 pb-2 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">
              {isVideo ? <Video className="h-3 w-3" /> : <Phone className="h-3 w-3" />}
              SOCIALY {isVideo ? 'video' : 'audio'}
            </p>
            <h2 className="mt-1 truncate font-display text-[1.4rem] sm:text-2xl">{peer?.name ?? 'SOCIALY call'}</h2>
            {peer && <p className="truncate text-xs text-white/60">@{peer.username}</p>}
          </div>
          <div className="shrink-0 text-right">
            {connectionIssue && (
              <span className="rounded-full bg-amber-400/20 px-3 py-1 text-[10px] font-bold text-amber-200 backdrop-blur">
                Reconnecting…
              </span>
            )}
            {phase === 'active' && !connectionIssue && (
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold tabular-nums backdrop-blur">
                {formatDuration(durationSeconds)}
              </span>
            )}
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center px-5 text-center">
          <div className={cn('max-w-md', showVideoSurface && 'sr-only')}>
            <p className="text-sm font-semibold text-white/85 sm:text-base">{status}</p>
            {phase === 'incoming' && (
              <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-white/55">
                {isVideo ? 'Camera and microphone start only after you accept.' : 'Microphone starts only after you accept.'}
              </p>
            )}
            {phase === 'outgoing' && (
              <p className="mt-2 text-xs text-white/50">Waiting for an answer…</p>
            )}
            {phase === 'connecting' && (
              <p className="mt-2 text-xs text-white/50">
                Getting your call ready. Stay here until the call connects.
              </p>
            )}
            {phase === 'ended' && (
              <p className="mt-2 text-xs text-white/50">
                {call?.answeredAt ? formatDuration(call.durationSeconds) : 'The call was not answered.'}
              </p>
            )}
            {connectionIssue && (
              <p className="mt-2 text-xs font-semibold text-amber-300">Reconnecting the call…</p>
            )}
          </div>
        </div>

        {showVideoSurface && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="pointer-events-auto text-center">
              {phase === 'connecting' && (
                <span className="inline-flex items-center gap-2 rounded-full bg-black/40 px-4 py-2 text-xs font-semibold backdrop-blur">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {connectionIssue ? 'Reconnecting…' : 'Connecting…'}
                </span>
              )}
            </div>
          </div>
        )}

        {showVideoSurface && localStream && (
          <div className="absolute bottom-28 right-4 z-10 h-36 w-24 overflow-hidden rounded-2xl border border-white/20 bg-black/40 shadow-lift sm:bottom-32 sm:right-7 sm:h-48 sm:w-32">
            <LocalPreview stream={localStream} hidden={cameraOff} />
            {cameraOff && (
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-white/70">
                Camera off
              </span>
            )}
          </div>
        )}

        <footer className="relative mt-auto px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-8 sm:px-8">
          {phase === 'incoming' && (
            <div className="mb-6 flex items-center justify-center gap-14">
              <div className="flex flex-col items-center gap-2">
                <ControlButton label="Decline call" danger onClick={() => void declineCall()} disabled={isEnding}>
                  <PhoneOff className="h-5 w-5" />
                </ControlButton>
                <span className="text-[10px] font-semibold text-white/60">Decline</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <ControlButton label="Accept call" accept onClick={() => void acceptCall()} disabled={isEnding}>
                  <Phone className="h-5 w-5" />
                </ControlButton>
                <span className="text-[10px] font-semibold text-white/60">Accept</span>
              </div>
            </div>
          )}

          {(phase === 'outgoing' || phase === 'preparing') && (
            <div className="flex flex-col items-center gap-2">
              <ControlButton
                label={call ? 'Cancel call' : 'Cancel preparing call'}
                danger
                onClick={() => {
                  if (call) void endCall();
                  else useCallStore.getState().reset();
                }}
                disabled={isEnding}
              >
                <PhoneOff className="h-5 w-5" />
              </ControlButton>
              <span className="text-[10px] font-semibold text-white/60">
                {call ? 'Cancel' : 'Cancel'}
              </span>
            </div>
          )}

          {['connecting', 'active'].includes(phase) && (
            <div className="flex flex-col items-center gap-4">
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                <div className="flex flex-col items-center gap-1.5">
                  <ControlButton label={muted ? 'Unmute microphone' : 'Mute microphone'} active={muted} onClick={toggleMute}>
                    {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                  </ControlButton>
                  <span className="text-[10px] font-semibold text-white/55">{muted ? 'Unmute' : 'Mute'}</span>
                </div>

                {isVideo && (
                  <div className="flex flex-col items-center gap-1.5">
                    <ControlButton label={cameraOff ? 'Turn camera on' : 'Turn camera off'} active={cameraOff} onClick={toggleCamera}>
                      {cameraOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
                    </ControlButton>
                    <span className="text-[10px] font-semibold text-white/55">{cameraOff ? 'Camera on' : 'Camera off'}</span>
                  </div>
                )}

                {isVideo && (
                  <div className="flex flex-col items-center gap-1.5">
                    <ControlButton
                      label={facingMode === 'user' ? 'Switch to back camera' : 'Switch to front camera'}
                      onClick={() => void switchCamera()}
                      disabled={switchingCamera}
                    >
                      {switchingCamera ? <Loader2 className="h-5 w-5 animate-spin" /> : <SwitchCamera className="h-5 w-5" />}
                    </ControlButton>
                    <span className="text-[10px] font-semibold text-white/55">Flip</span>
                  </div>
                )}

                <div className="flex flex-col items-center gap-1.5">
                  <ControlButton label={speakerMuted ? 'Turn speaker on' : 'Mute speaker'} active={speakerMuted} onClick={toggleSpeaker}>
                    {speakerMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                  </ControlButton>
                  <span className="text-[10px] font-semibold text-white/55">{speakerMuted ? 'Speaker on' : 'Speaker'}</span>
                </div>

                <div className="flex flex-col items-center gap-1.5">
                  <ControlButton label="End call" danger onClick={() => void endCall()} disabled={isEnding}>
                    <PhoneOff className="h-5 w-5" />
                  </ControlButton>
                  <span className="text-[10px] font-semibold text-white/55">End</span>
                </div>
              </div>

              {!isVideo && <AudioOutputControl />}
            </div>
          )}

          {phase === 'ended' && (
            <p className="text-center text-[11px] font-semibold text-white/45">Closing…</p>
          )}
        </footer>
      </div>

      {!showVideoSurface && (
        <RemoteMedia
          stream={remoteStream}
          showVideo={false}
          muted={speakerMuted}
          outputDeviceId={outputDeviceId}
        />
      )}
    </div>
  );

  return createPortal(content, document.body);
}
