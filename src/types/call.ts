import type { UserSummary } from './user';

export type CallType = 'audio' | 'video';
export type CallStatus = 'ringing' | 'active' | 'ended';
export type CallOutcome =
  | 'completed'
  | 'missed'
  | 'declined'
  | 'cancelled'
  | 'interrupted'
  | 'failed';

export type CallDirection = 'incoming' | 'outgoing';
export type CallPhase =
  | 'idle'
  | 'preparing'
  | 'outgoing'
  | 'incoming'
  | 'connecting'
  | 'active'
  | 'ended';

export type CameraFacing = 'user' | 'environment';
export type CallRole = 'caller' | 'callee';

export interface CallSession {
  id: string;
  conversationId: string;
  type: CallType;
  status: CallStatus;
  outcome: CallOutcome | null;
  direction: CallDirection;
  caller: UserSummary;
  callee: UserSummary;
  answeredAt: string | null;
  endedAt: string | null;
  durationSeconds: number;
  createdAt: string;
  expiresAt: string;
  canAnswer?: boolean;
  canCancel?: boolean;
  canEnd?: boolean;
  calleeOnline?: boolean;
}

export interface CallLogSummary {
  id: string;
  type: CallType;
  direction: CallDirection;
  outcome: CallOutcome | null;
  answeredAt: string | null;
  endedAt: string | null;
  durationSeconds: number;
}

export interface CallIncomingEvent {
  call: CallSession;
}

export interface CallAcceptedEvent {
  callId: string;
  conversationId: string;
  answeredAt: string;
}

export interface CallEndedEvent {
  callId: string;
  conversationId: string;
  outcome: CallOutcome;
  durationSeconds: number;
  answeredAt: string | null;
  endedAt: string;
  endedBy: string | null;
}

export interface CallSignalPayload {
  sdp?: string;
  candidate?: string;
  sdpMid?: string | null;
  sdpMLineIndex?: number | null;
  usernameFragment?: string | null;
}

export interface CallSignalEvent {
  callId: string;
  type: 'offer' | 'answer' | 'ice-candidate' | 'rejoin';
  from: string;
  payload: CallSignalPayload;
}

export interface CallSignalResult {
  ok: boolean;
  error?: string;
}

export interface IceServersResponse {
  iceServers: RTCIceServer[];
  turnEnabled: boolean;
  expiresAt: string | null;
}
