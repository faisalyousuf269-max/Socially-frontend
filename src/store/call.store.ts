import { create } from 'zustand';
import { callsService } from '@/services/calls.service';
import {
  WebRtcSession,
  acquireCallMedia,
  describeMediaError,
  signalPayloadForCandidate,
  type WebRtcCallbacks,
} from '@/services/webrtc.service';
import { realtimeService } from '@/services/realtime.service';
import { toastError, toastInfo } from '@/store/toast.store';
import { getErrorMessage, normalizeApiError } from '@/utils/api-error';
import { callRingtone } from '@/utils/ringtone';
import type {
  CallEndedEvent,
  CallIncomingEvent,
  CallRole,
  CallSession,
  CallSignalEvent,
  CallType,
  CameraFacing,
} from '@/types/call';

interface CallState {
  phase: 'idle' | 'preparing' | 'outgoing' | 'incoming' | 'connecting' | 'active' | 'ended';
  call: CallSession | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  connectionState: RTCPeerConnectionState | 'new';
  muted: boolean;
  cameraOff: boolean;
  facingMode: CameraFacing;
  switchingCamera: boolean;
  speakerMuted: boolean;
  outputDeviceId: string;
  durationSeconds: number;
  isEnding: boolean;
  error: string | null;
  bindRealtime: () => () => void;
  recoverIncoming: () => Promise<void>;
  startCall: (conversationId: string, type: CallType) => Promise<void>;
  acceptCall: () => Promise<void>;
  declineCall: () => Promise<void>;
  cancelCall: () => Promise<void>;
  endCall: () => Promise<void>;
  toggleMute: () => void;
  toggleCamera: () => void;
  switchCamera: () => Promise<void>;
  toggleSpeaker: () => void;
  setOutputDevice: (deviceId: string) => void;
  reset: () => void;
}

const initial = {
  phase: 'idle' as const,
  call: null,
  localStream: null,
  remoteStream: null,
  connectionState: 'new' as const,
  muted: false,
  cameraOff: false,
  facingMode: 'user' as CameraFacing,
  switchingCamera: false,
  speakerMuted: false,
  outputDeviceId: '',
  durationSeconds: 0,
  isEnding: false,
  error: null,
};

let peer: WebRtcSession | null = null;
let role: CallRole | null = null;
let localStreamRef: MediaStream | null = null;
let prepToken = 0;
let bound = false;
let durationTimer: ReturnType<typeof setInterval> | null = null;
let incomingTimer: ReturnType<typeof setTimeout> | null = null;
let offerWaitTimer: ReturnType<typeof setTimeout> | null = null;
let endedTimer: ReturnType<typeof setTimeout> | null = null;
let connectedAt = 0;
let reconnectAttempts = 0;

function stopStream(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {
      // The track may already have ended.
    }
  }
}

function clearCallTimers(): void {
  if (durationTimer) clearInterval(durationTimer);
  if (incomingTimer) clearTimeout(incomingTimer);
  if (offerWaitTimer) clearTimeout(offerWaitTimer);
  if (endedTimer) clearTimeout(endedTimer);
  durationTimer = null;
  incomingTimer = null;
  offerWaitTimer = null;
  endedTimer = null;
}

function stopAlerts(): void {
  callRingtone.stop();
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(0);
  }
}

function startVibration(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate([400, 220, 400]);
  }
}

function toastForSignalError(error?: string): void {
  if (error === 'SOCKET_UNAVAILABLE' || error === 'SIGNAL_TIMEOUT') {
    toastInfo('Reconnecting call', 'Hold on while SOCIALY restores your connection.');
  }
}

export const useCallStore = create<CallState>((set, get) => {
  function closeTransport(): void {
    if (peer) {
      peer.close();
      peer = null;
    }
    stopStream(localStreamRef);
    localStreamRef = null;
  }

  function finishEnded(call: CallSession): void {
    stopAlerts();
    clearCallTimers();
    closeTransport();
    role = null;
    connectedAt = 0;
    set({
      call,
      phase: 'ended',
      localStream: null,
      remoteStream: null,
      durationSeconds: call.durationSeconds ?? 0,
      isEnding: false,
      error: null,
      connectionState: 'closed',
    });
    endedTimer = setTimeout(() => {
      endedTimer = null;
      get().reset();
    }, 2600);
  }

  function resetAll(): void {
    prepToken += 1;
    stopAlerts();
    clearCallTimers();
    closeTransport();
    role = null;
    connectedAt = 0;
    reconnectAttempts = 0;
    set({ ...initial });
  }

  function failSetup(message: string, callId?: string, decline = false): void {
    if (decline && callId) {
      void callsService.decline(callId).catch(() => undefined);
    }
    resetAll();
    toastError('Call could not start', message);
  }

  function startDurationTimer(): void {
    if (durationTimer) clearInterval(durationTimer);
    connectedAt = Date.now();
    set({ durationSeconds: 0 });
    durationTimer = setInterval(() => {
      if (!connectedAt) return;
      set({ durationSeconds: Math.floor((Date.now() - connectedAt) / 1000) });
    }, 1000);
  }

  async function sendSignal(
    type: 'offer' | 'answer' | 'ice-candidate' | 'rejoin',
    payload: unknown,
  ): Promise<boolean> {
    const call = get().call;
    if (!call) return false;
    const result = await realtimeService.sendCallSignal({ callId: call.id, type, payload });
    if (!result.ok) {
      toastForSignalError(result.error);
      return false;
    }
    return true;
  }

  async function recoverTransport(): Promise<void> {
    if (!peer || !get().call) return;
    const activePeer = peer;
    reconnectAttempts += 1;
    if (reconnectAttempts > 3) {
      toastError('Call connection lost', 'The call could not be re-established.');
      await get().endCall();
      return;
    }

    try {
      if (role === 'caller') {
        activePeer.restartIce();
        const sdp = await activePeer.createOffer();
        await sendSignal('offer', { sdp });
      } else {
        await sendSignal('rejoin', {});
      }
    } catch {
      toastInfo('Reconnecting call', 'Trying to restore the connection…');
    }
  }

  async function ensurePeer(current: CallSession): Promise<WebRtcSession | null> {
    if (peer) return peer;
    if (!localStreamRef) return null;

    let iceServers: RTCIceServer[] = [];
    try {
      const config = await callsService.getIceServers();
      iceServers = config.iceServers;
      if (!config.turnEnabled) {
        // STUN-only works on many home networks but not behind symmetric NAT.
        // The server exposes turnEnabled so production misconfiguration is visible.
        console.warn('[SOCIALY calls] TURN is not configured; some networks may fail to connect.');
      }
    } catch {
      iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
    }

    if (get().call?.id !== current.id) return null;

    const callbacks: WebRtcCallbacks = {
      onRemoteStream: (stream) => set({ remoteStream: stream }),
      onIceCandidate: (candidate) => {
        void sendSignal('ice-candidate', signalPayloadForCandidate(candidate));
      },
      onConnectionState: (state) => {
        set({ connectionState: state });
        if (state === 'connected') {
          if (offerWaitTimer) {
            clearTimeout(offerWaitTimer);
            offerWaitTimer = null;
          }
          reconnectAttempts = 0;
          stopAlerts();
          if (get().phase !== 'active') {
            startDurationTimer();
            set({ phase: 'active', error: null });
          }
        } else if (state === 'failed') {
          void recoverTransport();
        }
      },
    };

    peer = new WebRtcSession(iceServers, localStreamRef, callbacks);
    set({ connectionState: 'new' });
    return peer;
  }

  async function setupCaller(current: CallSession): Promise<void> {
    const session = await ensurePeer(current);
    if (!session) {
      failSetup('Your microphone or camera is no longer available.', current.id, true);
      return;
    }
    try {
      const sdp = await session.createOffer();
      await sendSignal('offer', { sdp });
    } catch {
      toastInfo('Connecting call', 'Waiting for the other person to answer.');
    }
  }

  function scheduleOfferWait(current: CallSession): void {
    if (offerWaitTimer) clearTimeout(offerWaitTimer);
    offerWaitTimer = setTimeout(() => {
      offerWaitTimer = null;
      if (get().call?.id === current.id && get().phase === 'connecting') {
        void sendSignal('rejoin', {});
      }
    }, 8000);
  }

  async function handleIncoming(event: CallIncomingEvent): Promise<void> {
    const incoming = event.call;
    const state = get();
    if (!incoming || incoming.status !== 'ringing' || incoming.direction !== 'incoming') return;
    if (state.call?.id === incoming.id) return;

    // Another call cannot be answered while this account already has one. The
    // server's live-call index should prevent this, but a late duplicate event
    // must never replace the active UI.
    if (['preparing', 'outgoing', 'incoming', 'connecting', 'active'].includes(state.phase)) {
      void callsService.decline(incoming.id).catch(() => undefined);
      return;
    }

    resetAll();
    set({ call: incoming, phase: 'incoming', error: null });
    callRingtone.start('incoming');
    startVibration();

    const expiresAt = new Date(incoming.expiresAt).getTime();
    const delay = Math.max(0, expiresAt - Date.now()) + 1500;
    incomingTimer = setTimeout(() => {
      incomingTimer = null;
      void validateCallState(incoming.id, true);
    }, delay);
  }

  function handleAccepted(event: { callId: string }): void {
    const state = get();
    if (!state.call || state.call.id !== event.callId) return;
    if (state.phase !== 'outgoing' || state.isEnding) return;
    stopAlerts();
    set({ phase: 'connecting' });
    void setupCaller(state.call);
  }

  function handleEnded(event: CallEndedEvent): void {
    const state = get();
    if (!state.call || state.call.id !== event.callId) return;
    if (state.phase === 'ended') return;
    finishEnded({
      ...state.call,
      status: 'ended',
      outcome: event.outcome,
      answeredAt: event.answeredAt ?? state.call.answeredAt,
      endedAt: event.endedAt,
      durationSeconds: event.durationSeconds,
    });
  }

  async function handleSignal(event: CallSignalEvent): Promise<void> {
    const state = get();
    if (!state.call || state.call.id !== event.callId) return;

    if (event.type === 'rejoin') {
      if (role !== 'caller' || !peer) return;
      await recoverTransport();
      return;
    }

    if (event.type === 'offer') {
      if (!event.payload.sdp) return;
      if (offerWaitTimer) {
        clearTimeout(offerWaitTimer);
        offerWaitTimer = null;
      }
      if (!peer) {
        if (!state.call || role === 'caller') return;
        const session = await ensurePeer(state.call);
        if (!session) return;
      }
      try {
        const answer = await peer!.acceptOffer(event.payload.sdp);
        await sendSignal('answer', { sdp: answer });
      } catch {
        toastInfo('Connecting call', 'SOCIALY is reconnecting your call.');
      }
      return;
    }

    if (!peer) return;
    if (event.type === 'answer') {
      if (!event.payload.sdp) return;
      await peer.acceptAnswer(event.payload.sdp);
      return;
    }

    if (event.type === 'ice-candidate') {
      await peer.addIceCandidate(event.payload as RTCIceCandidateInit);
    }
  }

  async function validateCallState(callId: string, fromTimeout = false): Promise<void> {
    const state = get();
    if (!state.call || state.call.id !== callId) return;
    try {
      const fresh = await callsService.get(callId);
      if (get().call?.id !== callId) return;

      if (fresh.status === 'ended') {
        finishEnded(fresh);
        return;
      }

      set({ call: { ...get().call!, ...fresh } });

      if (fresh.status === 'active' && state.phase === 'outgoing' && !peer) {
        stopAlerts();
        set({ phase: 'connecting' });
        await setupCaller(get().call!);
        return;
      }

      if (fresh.status === 'active' && state.phase === 'connecting' && !peer && localStreamRef) {
        if (role === 'caller') await setupCaller(fresh);
        else {
          await ensurePeer(fresh);
          scheduleOfferWait(fresh);
        }
        return;
      }

      // The socket reconnected while signaling was in flight. Re-send the
      // pending offer instead of waiting for a rejoin timeout.
      if (fresh.status === 'active' && state.phase === 'connecting' && peer) {
        if (role === 'caller') {
          const sdp = peer.pc.localDescription?.sdp;
          if (sdp) await sendSignal('offer', { sdp });
          else await setupCaller(fresh);
        } else {
          scheduleOfferWait(fresh);
        }
        return;
      }

      // An established call whose transport dropped during the socket outage.
      if (
        fresh.status === 'active' &&
        get().phase === 'active' &&
        peer &&
        get().connectionState !== 'connected'
      ) {
        await recoverTransport();
      }

      if (fresh.status === 'ringing' && fromTimeout && state.phase === 'incoming') {
        // The server expired the call between our timer and this check.
        finishEnded({ ...fresh, status: 'ended', outcome: 'missed', endedAt: new Date().toISOString() });
      }
    } catch {
      if (fromTimeout && get().call?.id === callId && get().phase !== 'ended') {
        finishEnded({
          ...get().call!,
          status: 'ended',
          outcome: 'failed',
          endedAt: new Date().toISOString(),
        });
      } else if (get().call?.id === callId) {
        toastInfo('Reconnecting call', 'SOCIALY could not refresh the call state yet.');
      }
    }
  }

  return {
    ...initial,

    bindRealtime: () => {
      if (bound) return () => undefined;
      bound = true;

      const offEvents = realtimeService.subscribeToCallEvents({
        incoming: (event) => void handleIncoming(event).catch(() => undefined),
        accepted: (event) => handleAccepted(event),
        ended: (event) => handleEnded(event),
        signal: (event) => void handleSignal(event).catch(() => undefined),
      });
      const offReconnect = realtimeService.onReconnect(() => {
        const call = get().call;
        if (call) {
          void validateCallState(call.id);
        } else {
          void get().recoverIncoming();
        }
      });

      return () => {
        offEvents();
        offReconnect();
        bound = false;
      };
    },

    /**
     * A call that started while the app was closed was announced by Web Push,
     * not by the socket. On launch, recover a still-ringing incoming call so
     * tapping the notification opens the call UI instead of only the chat.
     */
    recoverIncoming: async () => {
      const state = get();
      if (!realtimeService.isConfigured) return;
      if (!['idle', 'ended'].includes(state.phase) || state.isEnding) return;
      const active = await callsService.getActive().catch(() => null);
      if (!active || active.status !== 'ringing' || active.direction !== 'incoming') return;
      await handleIncoming({ call: active });
    },

    startCall: async (conversationId, type) => {
      const state = get();
      if (!['idle', 'ended'].includes(state.phase) || state.isEnding) return;
      if (!realtimeService.isConfigured) {
        toastError(
          'Calling is unavailable',
          'Calls cannot start on this device right now. Please try again later.',
        );
        return;
      }
      if (!realtimeService.isConnected) {
        toastError(
          'Calling is not ready yet',
          'SOCIALY is still getting ready. Try again in a moment.',
        );
        return;
      }

      if (state.phase === 'ended') resetAll();
      const token = ++prepToken;
      set({ ...initial, phase: 'preparing' });

      let stream: MediaStream | null = null;
      try {
        stream = await acquireCallMedia(type, 'user');
        if (token !== prepToken) {
          stopStream(stream);
          return;
        }
        localStreamRef = stream;
        set({ localStream: stream });

        const call = await callsService.initiate(conversationId, type);
        if (token !== prepToken) {
          stopStream(stream);
          void callsService.cancel(call.id).catch(() => undefined);
          return;
        }

        role = 'caller';
        set({
          call,
          phase: 'outgoing',
          error: null,
          muted: false,
          cameraOff: false,
          facingMode: 'user',
          connectionState: 'new',
        });
        callRingtone.start('outgoing');
      } catch (error) {
        prepToken += 1;
        closeTransport();
        set({ ...initial });
        toastError('Call could not start', getErrorMessage(error));
      }
    },

    acceptCall: async () => {
      const state = get();
      if (state.phase !== 'incoming' || !state.call || state.isEnding) return;
      const call = state.call;
      const token = ++prepToken;
      stopAlerts();
      set({ phase: 'preparing', error: null });

      let stream: MediaStream | null = null;
      try {
        stream = await acquireCallMedia(call.type, 'user');
        if (token !== prepToken) {
          stopStream(stream);
          return;
        }
        localStreamRef = stream;
        set({ localStream: stream });

        const accepted = await callsService.accept(call.id);
        if (token !== prepToken) {
          stopStream(stream);
          return;
        }

        role = 'callee';
        set({ call: accepted, phase: 'connecting', connectionState: 'new' });
        if (incomingTimer) {
          clearTimeout(incomingTimer);
          incomingTimer = null;
        }
        await ensurePeer(accepted);
        scheduleOfferWait(accepted);
      } catch (error) {
        const message = getErrorMessage(error);
        if (stream) {
          // Media was acquired but accepting failed (network or an expired
          // call). End it so the caller is not left ringing.
          prepToken += 1;
          closeTransport();
          set({ ...initial });
          void callsService.end(call.id).catch(() => undefined);
          toastError('Call could not be answered', message);
          return;
        }
        failSetup(message, call.id, true);
      }
    },

    declineCall: async () => {
      const state = get();
      if (state.phase !== 'incoming' || !state.call || state.isEnding) return;
      set({ isEnding: true });
      try {
        const ended = await callsService.decline(state.call.id);
        finishEnded(ended);
      } catch (error) {
        const normalized = normalizeApiError(error);
        if (normalized.status === 409 || normalized.status === 404) {
          try {
            const fresh = await callsService.get(state.call.id);
            finishEnded(fresh);
            return;
          } catch {
            resetAll();
            return;
          }
        }
        set({ isEnding: false });
        toastError('Could not decline the call', getErrorMessage(error));
      }
    },

    cancelCall: async () => {
      const state = get();
      if (state.phase === 'preparing' && !state.call) {
        resetAll();
        return;
      }
      if (!state.call || state.isEnding) {
        resetAll();
        return;
      }
      if (state.phase === 'incoming') {
        await get().declineCall();
        return;
      }
      set({ isEnding: true });
      try {
        const ended = await callsService.cancel(state.call.id);
        finishEnded(ended);
      } catch (error) {
        const normalized = normalizeApiError(error);
        if (normalized.status === 409) {
          // The other person answered at the same moment. End the now-active
          // call instead of leaving it running in the background.
          try {
            const ended = await callsService.end(state.call.id);
            finishEnded(ended);
            return;
          } catch {
            // Fall through to the visible retry state.
          }
        }
        set({ isEnding: false });
        toastError('Could not cancel the call', getErrorMessage(error));
      }
    },

    endCall: async () => {
      const state = get();
      if (!state.call || state.isEnding) {
        if (state.phase === 'preparing') resetAll();
        return;
      }
      if (state.phase === 'incoming') {
        await get().declineCall();
        return;
      }
      if (state.phase === 'outgoing') {
        await get().cancelCall();
        return;
      }
      set({ isEnding: true });
      try {
        const ended = await callsService.end(state.call.id);
        finishEnded(ended);
      } catch (error) {
        const normalized = normalizeApiError(error);
        if (normalized.status === 404) {
          resetAll();
          return;
        }
        if (normalized.status === 409) {
          try {
            const fresh = await callsService.get(state.call.id);
            finishEnded(fresh);
            return;
          } catch {
            // Keep the call UI so the user can retry.
          }
        }
        set({ isEnding: false });
        toastError(
          'Could not end the call',
          `${getErrorMessage(error)} Check your connection and try again.`,
        );
      }
    },

    toggleMute: () => {
      const next = !get().muted;
      localStreamRef?.getAudioTracks().forEach((track) => {
        track.enabled = !next;
      });
      set({ muted: next });
    },

    toggleCamera: () => {
      if (get().call?.type !== 'video') return;
      const next = !get().cameraOff;
      localStreamRef?.getVideoTracks().forEach((track) => {
        track.enabled = !next;
      });
      set({ cameraOff: next });
    },

    switchCamera: async () => {
      const state = get();
      if (state.call?.type !== 'video' || state.switchingCamera) return;
      if (!navigator.mediaDevices?.getUserMedia) return;

      const nextFacing: CameraFacing = state.facingMode === 'user' ? 'environment' : 'user';
      set({ switchingCamera: true });
      try {
        const videoOnly = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: nextFacing } },
          audio: false,
        });
        const nextTrack = videoOnly.getVideoTracks()[0];
        if (!nextTrack) throw new Error('This device has no other camera.');

        if (state.call.id !== get().call?.id) {
          stopStream(videoOnly);
          return;
        }

        nextTrack.enabled = !state.cameraOff;
        const audioTracks = localStreamRef?.getAudioTracks() ?? [];
        localStreamRef?.getVideoTracks().forEach((track) => track.stop());
        localStreamRef = new MediaStream([...audioTracks, nextTrack]);
        await peer?.replaceVideoTrack(nextTrack);
        set({ localStream: localStreamRef, facingMode: nextFacing });
      } catch (error) {
        toastError('Could not switch camera', describeMediaError(error, 'video'));
      } finally {
        set({ switchingCamera: false });
      }
    },

    toggleSpeaker: () => set((state) => ({ speakerMuted: !state.speakerMuted })),

    setOutputDevice: (deviceId) => set({ outputDeviceId: deviceId }),

    reset: resetAll,
  };
});
