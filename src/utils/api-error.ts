import { isAxiosError } from 'axios';
import type { ApiErrorPayload } from '@/types/api';

export class ApiError extends Error {
  status: number;
  code?: string;
  fieldErrors?: Record<string, string[]>;

  constructor(message: string, status = 0, code?: string, fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

const CODE_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'That email, username or password does not match our records.',
  INVALID_PASSWORD: 'Your current password is incorrect.',
  USERNAME_TAKEN: 'That username is already in use. Try another one.',
  EMAIL_TAKEN: 'An account already uses that email address.',
  REGISTRATION_CLOSED: 'New registrations are paused right now. Please check back later.',
  ACCOUNT_SUSPENDED: 'This account is suspended. Contact support if you believe this is a mistake.',
  ACCOUNT_INACTIVE: 'This account is not active yet. Check your email or contact support.',
  ADMIN_ACCESS_REQUIRED: 'This account does not have administrator access.',
  INVALID_TOKEN: 'That link is invalid or has expired. Request a new one.',
  REFRESH_MISSING: 'Your session has expired. Please sign in again.',
  REFRESH_INVALID: 'Your session has expired. Please sign in again.',
  SESSION_INVALID: 'Your session has expired. Please sign in again.',
  ACCOUNT_NOT_FOUND: 'We could not find that account.',
  RATE_LIMITED: 'You are moving a little fast. Please wait a moment and try again.',
  VALIDATION_ERROR: 'Some details need your attention. Please check the form and try again.',
  MEDIA_REQUIRED: 'Add at least one photo or video before publishing.',
  MEDIA_NOT_OWNED: 'One of those files could not be verified. Upload it again and retry.',
  MESSAGING_BLOCKED: 'You cannot send messages to this account.',
  INVALID_RECIPIENT: 'Choose someone you are allowed to message.',
  RECIPIENT_REQUIRED: 'Choose at least one person to send this to.',
  TOO_MANY_RECIPIENTS: 'That is too many people at once. Choose fewer recipients.',
  MESSAGE_REQUIRED: 'Write a message, share a post, or record a voice message.',
  MESSAGE_CONTENT_CONFLICT: 'Send a post or a voice message, not both.',
  PRIVATE_ACCOUNT: 'This account is private. Follow them to see this content.',
  NOT_CONNECTED: 'You can only message people you follow or who follow you.',
  NOT_OWNER: 'You can only change content that belongs to you.',
  POST_NOT_FOUND: 'That post is no longer available.',
  COMMENT_NOT_FOUND: 'That comment is no longer available.',
  CONVERSATION_NOT_FOUND: 'That conversation is no longer available.',
  NOTIFICATION_NOT_FOUND: 'That notification is no longer available.',
  CALL_NOT_FOUND: 'That call is no longer available.',
  CALL_BUSY: 'This person is already on another call. Try again shortly.',
  CALL_ENDED: 'This call has already ended.',
  CALL_EXPIRED: 'This call is no longer ringing.',
  CALL_FORBIDDEN: 'You cannot join this call.',
  SHARED_CONTENT_FORBIDDEN: 'That post cannot be shared with this person.',
  SHARED_CONTENT_NOT_FOUND: 'That post is no longer available.',
  FILE_TOO_LARGE: 'That file is too large. Choose a smaller file and try again.',
  FILE_REQUIRED: 'Choose a file to upload.',
  UNSUPPORTED_MEDIA_TYPE: 'That file type is not supported for this upload.',
  VOICE_MESSAGE_NOT_FOUND: 'That voice message could not be found. Record it again and retry.',
  VOICE_METADATA_MISSING: 'The voice message length could not be verified. Record it again.',
  VOICE_TOO_LONG: 'Voice messages must be 5 minutes or shorter.',
  VIDEO_METADATA_MISSING: 'This media is still being processed. Please try again in a moment.',
  VIDEO_TOO_LONG: 'That video is too long. Choose a shorter clip and try again.',
  STORY_TOO_LONG: 'Story videos must be 60 seconds or shorter.',
  UPLOAD_NOT_FOUND: 'We could not find that upload. Upload the file again.',
  UPLOAD_FAILED: 'The upload did not finish. Please try again.',
  UPLOAD_INCOMPLETE: 'The upload did not finish. Please try again.',
  UPLOAD_UNAVAILABLE: 'Media uploads are unavailable right now. Please try again later.',
  UPLOAD_STORAGE_FORBIDDEN: 'Media storage rejected this upload. Please try again or contact support.',
  UPLOAD_STORAGE_UNAVAILABLE: 'Media storage is unavailable right now. Please try again.',
  ROUTE_NOT_FOUND: 'We could not find that page.',
  NETWORK_ERROR: 'We could not connect to SOCIALY. Check your internet connection and try again.',
  ERR_NETWORK: 'We could not connect to SOCIALY. Check your internet connection and try again.',
};

function firstFieldError(errors?: Record<string, string[]>): string | undefined {
  if (!errors) return undefined;
  for (const messages of Object.values(errors)) {
    const message = messages?.find((entry) => entry.trim().length > 0);
    if (message) return message;
  }
  return undefined;
}

function serverMessageFor(status: number, data?: ApiErrorPayload): string | undefined {
  if (status < 400 || status >= 500) return undefined;
  const message = data?.message?.trim();
  if (!message || message.length > 300) return undefined;
  return message;
}

function messageForStatus(status: number, code?: string): string {
  if (code && CODE_MESSAGES[code]) return CODE_MESSAGES[code];

  switch (status) {
    case 400:
    case 422:
      return 'Some details need your attention. Please check the form and try again.';
    case 401:
      return 'Your session has expired. Please sign in again.';
    case 403:
      return 'You do not have permission to do that.';
    case 404:
      return 'We could not find what you were looking for.';
    case 409:
      return 'That action conflicts with something already here. Refresh and try again.';
    case 410:
      return 'That action is no longer available.';
    case 413:
      return 'That file is too large. Choose a smaller file and try again.';
    case 429:
      return 'You are moving a little fast. Please wait a moment and try again.';
    default:
      return status >= 500
        ? 'SOCIALY is having a moment. Please try again shortly.'
        : 'Something did not work as expected. Please try again.';
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (isAxiosError<ApiErrorPayload>(error)) {
    if (!error.response) {
      const code = error.code ?? 'NETWORK_ERROR';
      return new ApiError(messageForStatus(0, code), 0, code);
    }

    const status = error.response.status;
    const payload = error.response.data;
    const code = payload?.code;
    const fieldErrors = payload?.errors;

    // Field-level validation details and server-authored 4xx messages are more
    // useful than a generic status message (e.g. why a voice note was rejected).
    const message =
      (code === 'VALIDATION_ERROR' ? firstFieldError(fieldErrors) : undefined) ??
      (CODE_MESSAGES[code ?? ''] ? messageForStatus(status, code) : undefined) ??
      serverMessageFor(status, payload) ??
      messageForStatus(status, code);

    return new ApiError(message, status, code, fieldErrors);
  }

  if (error instanceof Error) {
    return new ApiError('Something did not work as expected. Please try again.');
  }

  return new ApiError('Something did not work as expected. Please try again.');
}

export function getErrorMessage(error: unknown): string {
  return normalizeApiError(error).message;
}

export function isApiUnavailable(error: unknown): boolean {
  const normalized = normalizeApiError(error);
  return normalized.status === 0 || normalized.status === 404 || normalized.status === 501;
}

export function isEndpointMissing(error: unknown): boolean {
  const status = normalizeApiError(error).status;
  return status === 404 || status === 501;
}

export function isUnauthorized(error: unknown): boolean {
  return normalizeApiError(error).status === 401;
}

export function getFieldErrors(error: unknown): Record<string, string[]> {
  return normalizeApiError(error).fieldErrors ?? {};
}
