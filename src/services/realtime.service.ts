import { io, type Socket } from 'socket.io-client';
import { env } from '@/config/env';
import type { SocialNotification } from '@/types/notification';
import type { MessageNewEvent, MessageReadEvent } from '@/types/message';
import type { FollowUpdateEvent } from '@/types/user';
import type {
  CallAcceptedEvent,
  CallEndedEvent,
  CallIncomingEvent,
  CallSignalEvent,
  CallSignalResult,
} from '@/types/call';

type NotificationHandler = (notification: SocialNotification) => void;
type StoryHandler = (event: { authorId: string; storyId: string }) => void;
type MessageHandler = (event: MessageNewEvent) => void;
type ReadReceiptHandler = (event: MessageReadEvent) => void;
type FollowUpdateHandler = (event: FollowUpdateEvent) => void;
type ReconnectHandler = () => void;

export interface CallEventHandlers {
  incoming?: (event: CallIncomingEvent) => void;
  accepted?: (event: CallAcceptedEvent) => void;
  ended?: (event: CallEndedEvent) => void;
  signal?: (event: CallSignalEvent) => void;
}

const SIGNAL_TIMEOUT_MS = 6000;

class RealtimeService {
  private socket: Socket | null = null;
  private activeConversation: string | null = null;
  private activePost: string | null = null;
  private connectedOnce = false;
  private visibilityHandler: (() => void) | null = null;
  private reconnectHandlers = new Set<ReconnectHandler>();

  get isConfigured(): boolean {
    return Boolean(env.socketUrl);
  }

  get isConnected(): boolean {
    return Boolean(this.socket?.connected);
  }

  /** The conversation this client is currently reading, if any. */
  getActiveConversation(): string | null {
    return this.activeConversation;
  }

  /** The post detail this client is currently reading, if any. */
  getActivePost(): string | null {
    return this.activePost;
  }

  private connect(): Socket | null {
    if (!env.socketUrl) return null;
    if (!this.socket) {
      this.socket = io(`${env.socketUrl}/notifications`, {
        withCredentials: true,
        autoConnect: true,
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 800,
        reconnectionDelayMax: 5000,
      });
      this.socket.on('connect', () => {
        this.emitVisibility();
        if (this.activeConversation) {
          this.socket?.emit('conversation:focus', this.activeConversation);
        }
        if (this.activePost) {
          this.socket?.emit('post:focus', this.activePost);
        }
        if (this.connectedOnce) {
          for (const handler of this.reconnectHandlers) {
            try {
              handler();
            } catch {
              // A reconnect listener must not break the socket.
            }
          }
        }
        this.connectedOnce = true;
      });

      if (typeof document !== 'undefined') {
        this.visibilityHandler = () => this.emitVisibility();
        document.addEventListener('visibilitychange', this.visibilityHandler);
      }
    }
    return this.socket;
  }

  // The socket stays connected while the tab is hidden or the phone is locked.
  // Tell the server so it can still deliver a push for calls and messages the
  // user cannot actually see.
  private emitVisibility(): void {
    if (!this.socket) return;
    const state =
      typeof document === 'undefined' || document.visibilityState === 'visible'
        ? 'visible'
        : 'hidden';
    this.socket.emit('client:visibility', state);
  }

  subscribeToNotifications(handler: NotificationHandler): () => void {
    const socket = this.connect();
    if (!socket) return () => undefined;

    socket.on('notification:new', handler);
    return () => {
      socket.off('notification:new', handler);
    };
  }

  subscribeToStories(handler: StoryHandler): () => void {
    const socket = this.connect();
    if (!socket) return () => undefined;

    socket.on('story:new', handler);
    return () => {
      socket.off('story:new', handler);
    };
  }

  subscribeToFollowUpdates(handler: FollowUpdateHandler): () => void {
    const socket = this.connect();
    if (!socket) return () => undefined;

    socket.on('follow:update', handler);
    return () => {
      socket.off('follow:update', handler);
    };
  }

  subscribeToMessages(handler: MessageHandler): () => void {
    const socket = this.connect();
    if (!socket) return () => undefined;

    socket.on('message:new', handler);
    return () => {
      socket.off('message:new', handler);
    };
  }

  subscribeToReadReceipts(handler: ReadReceiptHandler): () => void {
    const socket = this.connect();
    if (!socket) return () => undefined;

    socket.on('messages:read', handler);
    return () => {
      socket.off('messages:read', handler);
    };
  }

  subscribeToCallEvents(handlers: CallEventHandlers): () => void {
    const socket = this.connect();
    if (!socket) return () => undefined;

    if (handlers.incoming) socket.on('call:incoming', handlers.incoming);
    if (handlers.accepted) socket.on('call:accepted', handlers.accepted);
    if (handlers.ended) socket.on('call:ended', handlers.ended);
    if (handlers.signal) socket.on('call:signal', handlers.signal);

    return () => {
      if (handlers.incoming) socket.off('call:incoming', handlers.incoming);
      if (handlers.accepted) socket.off('call:accepted', handlers.accepted);
      if (handlers.ended) socket.off('call:ended', handlers.ended);
      if (handlers.signal) socket.off('call:signal', handlers.signal);
    };
  }

  onReconnect(handler: ReconnectHandler): () => void {
    this.connect();
    this.reconnectHandlers.add(handler);
    return () => {
      this.reconnectHandlers.delete(handler);
    };
  }

  sendCallSignal(payload: {
    callId: string;
    type: 'offer' | 'answer' | 'ice-candidate' | 'rejoin';
    payload: unknown;
  }): Promise<CallSignalResult> {
    const socket = this.connect();
    if (!socket || !socket.connected) {
      return Promise.resolve({ ok: false, error: 'SOCKET_UNAVAILABLE' });
    }

    return new Promise((resolve) => {
      let settled = false;
      const timeoutRef: { id: number | null } = { id: null };
      const finish = (result: CallSignalResult) => {
        if (settled) return;
        settled = true;
        if (timeoutRef.id !== null) window.clearTimeout(timeoutRef.id);
        resolve(result);
      };

      timeoutRef.id = window.setTimeout(
        () => finish({ ok: false, error: 'SIGNAL_TIMEOUT' }),
        SIGNAL_TIMEOUT_MS,
      );

      socket.emit('call:signal', payload, (response: CallSignalResult | undefined) => {
        finish(response ?? { ok: false, error: 'SIGNAL_FAILED' });
      });
    });
  }

  /**
   * Tells the backend which conversation is open so it can suppress a push for
   * a message the user is already reading. Best effort by design.
   */
  setActiveConversation(conversationId: string | null): void {
    this.activeConversation = conversationId;
    const socket = this.connect();
    if (!socket) return;
    if (conversationId) {
      socket.emit('conversation:focus', conversationId);
    } else {
      socket.emit('conversation:blur');
    }
  }

  /**
   * Tells the backend which post detail is open so it can suppress a push for
   * a like or comment the user is already looking at. Best effort by design.
   */
  setActivePost(postId: string | null): void {
    this.activePost = postId;
    const socket = this.connect();
    if (!socket) return;
    if (postId) {
      socket.emit('post:focus', postId);
    } else {
      socket.emit('post:blur');
    }
  }

  disconnect(): void {
    if (this.visibilityHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
    }
    this.visibilityHandler = null;
    this.socket?.disconnect();
    this.socket = null;
    this.connectedOnce = false;
  }
}

export const realtimeService = new RealtimeService();
