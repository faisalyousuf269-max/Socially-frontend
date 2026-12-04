import { apiClient, getApiBaseUrl } from './api';
import { unwrap } from './response';
import type { ApiEnvelope } from '@/types/api';
import type { CallSession, CallType, IceServersResponse } from '@/types/call';

export const callsService = {
  async initiate(conversationId: string, type: CallType): Promise<CallSession> {
    const response = await apiClient.post<ApiEnvelope<{ call: CallSession }>>('/calls', {
      conversationId,
      type,
    });
    return unwrap(response).call;
  },

  async getActive(): Promise<CallSession | null> {
    const response = await apiClient.get<ApiEnvelope<{ call: CallSession | null }>>('/calls/active');
    return unwrap(response).call;
  },

  async get(callId: string): Promise<CallSession> {
    const response = await apiClient.get<ApiEnvelope<{ call: CallSession }>>(
      `/calls/${encodeURIComponent(callId)}`,
    );
    return unwrap(response).call;
  },

  async accept(callId: string): Promise<CallSession> {
    const response = await apiClient.post<ApiEnvelope<{ call: CallSession }>>(
      `/calls/${encodeURIComponent(callId)}/accept`,
    );
    return unwrap(response).call;
  },

  async decline(callId: string): Promise<CallSession> {
    const response = await apiClient.post<ApiEnvelope<{ call: CallSession }>>(
      `/calls/${encodeURIComponent(callId)}/decline`,
    );
    return unwrap(response).call;
  },

  async cancel(callId: string): Promise<CallSession> {
    const response = await apiClient.post<ApiEnvelope<{ call: CallSession }>>(
      `/calls/${encodeURIComponent(callId)}/cancel`,
    );
    return unwrap(response).call;
  },

  async end(callId: string): Promise<CallSession> {
    const response = await apiClient.post<ApiEnvelope<{ call: CallSession }>>(
      `/calls/${encodeURIComponent(callId)}/end`,
    );
    return unwrap(response).call;
  },

  async getIceServers(): Promise<IceServersResponse> {
    const response = await apiClient.get<ApiEnvelope<IceServersResponse>>('/calls/ice-servers');
    return unwrap(response);
  },

  /**
   * Best-effort hangup when the tab is closed or reloaded. `keepalive` lets the
   * request outlive the page, and cookies still authenticate it.
   */
  endOnUnload(callId: string, phase: string): void {
    const path =
      phase === 'outgoing' || phase === 'preparing'
        ? `/calls/${encodeURIComponent(callId)}/cancel`
        : `/calls/${encodeURIComponent(callId)}/end`;
    try {
      void fetch(`${getApiBaseUrl()}${path}`, {
        method: 'POST',
        credentials: 'include',
        keepalive: true,
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      }).catch(() => undefined);
    } catch {
      // Unloading must never be blocked by a network failure.
    }
  },
};
