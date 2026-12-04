import type { CallSignalPayload } from '@/types/call';

export interface WebRtcCallbacks {
  onRemoteStream: (stream: MediaStream) => void;
  onIceCandidate: (candidate: RTCIceCandidate) => void;
  onConnectionState: (state: RTCPeerConnectionState) => void;
}

/**
 * Thin RTCPeerConnection wrapper. It owns only transport concerns; call state,
 * media acquisition and signaling remain in the call store.
 */
export class WebRtcSession {
  readonly pc: RTCPeerConnection;
  private remoteStream = new MediaStream();
  private pendingCandidates: RTCIceCandidateInit[] = [];

  constructor(
    iceServers: RTCIceServer[],
    localStream: MediaStream,
    callbacks: WebRtcCallbacks,
  ) {
    this.pc = new RTCPeerConnection({
      iceServers,
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require',
      iceCandidatePoolSize: 2,
    });

    for (const track of localStream.getTracks()) {
      this.pc.addTrack(track, localStream);
    }

    this.pc.onicecandidate = (event) => {
      if (event.candidate) callbacks.onIceCandidate(event.candidate);
    };

    this.pc.ontrack = (event) => {
      if (event.streams[0]) {
        this.remoteStream = event.streams[0];
      } else if (!this.remoteStream.getTracks().some((track) => track.id === event.track.id)) {
        this.remoteStream.addTrack(event.track);
      }
      callbacks.onRemoteStream(this.remoteStream);
    };

    this.pc.onconnectionstatechange = () => {
      callbacks.onConnectionState(this.pc.connectionState);
    };
  }

  async createOffer(): Promise<string> {
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    return this.pc.localDescription?.sdp ?? offer.sdp ?? '';
  }

  async acceptOffer(sdp: string): Promise<string> {
    await this.pc.setRemoteDescription({ type: 'offer', sdp });
    await this.flushCandidates();
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    return this.pc.localDescription?.sdp ?? answer.sdp ?? '';
  }

  async acceptAnswer(sdp: string): Promise<void> {
    if (this.pc.signalingState !== 'have-local-offer') return;
    await this.pc.setRemoteDescription({ type: 'answer', sdp });
    await this.flushCandidates();
  }

  async addIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    if (!this.pc.remoteDescription) {
      this.pendingCandidates.push(candidate);
      return;
    }
    try {
      await this.pc.addIceCandidate(candidate);
    } catch {
      // Candidates can arrive after a renegotiation; dropping a stale one is safe.
    }
  }

  async replaceVideoTrack(track: MediaStreamTrack): Promise<void> {
    const sender = this.pc.getSenders().find((item) => item.track?.kind === 'video');
    if (sender) await sender.replaceTrack(track);
    else await this.pc.addTrack(track, new MediaStream([track]));
  }

  restartIce(): void {
    this.pc.restartIce();
  }

  close(): void {
    try {
      this.pc.ontrack = null;
      this.pc.onicecandidate = null;
      this.pc.onconnectionstatechange = null;
      this.pc.close();
    } catch {
      // Already closed.
    }
    this.pendingCandidates = [];
  }

  private async flushCandidates(): Promise<void> {
    const queued = this.pendingCandidates;
    this.pendingCandidates = [];
    for (const candidate of queued) {
      try {
        await this.pc.addIceCandidate(candidate);
      } catch {
        // Ignore candidates that no longer apply to this description.
      }
    }
  }
}

export function signalPayloadForCandidate(candidate: RTCIceCandidate): CallSignalPayload {
  const json = candidate.toJSON();
  return {
    candidate: json.candidate ?? '',
    sdpMid: json.sdpMid ?? null,
    sdpMLineIndex: json.sdpMLineIndex ?? null,
    usernameFragment: json.usernameFragment ?? null,
  };
}

export async function acquireCallMedia(
  type: 'audio' | 'video',
  facingMode: 'user' | 'environment' = 'user',
): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('This browser does not support audio and video calls.');
  }

  const audio: MediaTrackConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };

  const constraints: MediaStreamConstraints =
    type === 'video'
      ? {
          audio,
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        }
      : { audio, video: false };

  try {
    return await navigator.mediaDevices.getUserMedia(constraints);
  } catch (error) {
    throw new Error(describeMediaError(error, type));
  }
}

export function describeMediaError(error: unknown, type: 'audio' | 'video'): string {
  const name = (error as { name?: string })?.name ?? '';
  const device = type === 'video' ? 'camera and microphone' : 'microphone';
  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return `SOCIALY needs ${device} permission to start the call. Allow access in your browser settings and try again.`;
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return `No ${device} was found on this device.`;
    case 'NotReadableError':
    case 'TrackStartError':
      return `Your ${device} is already in use by another app. Close it and try again.`;
    case 'OverconstrainedError':
    case 'ConstraintNotSatisfiedError':
      return `This device cannot provide the requested ${type === 'video' ? 'camera' : 'microphone'} quality.`;
    default:
      return `Could not access your ${device}. Check your browser permissions and try again.`;
  }
}
