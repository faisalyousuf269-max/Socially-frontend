export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiErrorPayload {
  success?: false;
  message?: string;
  code?: string;
  errors?: Record<string, string[]>;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface CursorQuery {
  cursor?: string | null;
  limit?: number;
}

export interface MessageResponse {
  message: string;
}

export type EndpointAvailability = 'available' | 'unavailable';
