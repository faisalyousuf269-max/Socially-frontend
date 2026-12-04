import axios, { type AxiosProgressEvent } from 'axios';
import { apiClient } from './api';
import { unwrap } from './response';
import type { ApiEnvelope } from '@/types/api';
import type { UploadedAsset, UploadAuthorization, UploadPurpose } from '@/types/post';
import { ApiError, normalizeApiError } from '@/utils/api-error';

interface UploadResponse {
  asset: UploadedAsset;
}

export interface UploadOptions {
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

interface CloudinaryUploadResult {
  public_id?: string;
  resource_type?: string;
  bytes?: number;
  duration?: number;
  secure_url?: string;
  error?: { message?: string };
}

/**
 * Files are sent straight from the browser to Cloudinary: the API only signs the
 * upload and verifies the result, because serverless request bodies are capped at
 * ~4.5 MB. Cloudinary also refuses single requests over 100 MB, so anything
 * larger is uploaded in chunks.
 */
const DEFAULT_CHUNK_BYTES = 20 * 1024 * 1024;

function isCanceled(error: unknown): boolean {
  return axios.isCancel(error) || (error as { code?: string })?.code === 'ERR_CANCELED';
}

function formatMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(bytes < 100 * 1024 * 1024 ? 1 : 0);
}

function uploadFailure(error: unknown, maxMb: number): ApiError {
  const response = axios.isAxiosError(error) ? error.response : undefined;
  const payload = response?.data as CloudinaryUploadResult | undefined;
  const upstream = payload?.error?.message;

  if (upstream && /too large|maximum.+size|file size/i.test(upstream)) {
    return new ApiError(
      `That file is too large. The maximum for this upload is ${maxMb} MB.`,
      413,
      'FILE_TOO_LARGE',
    );
  }
  if (upstream) {
    return new ApiError(`Upload failed: ${upstream}`, response?.status ?? 502, 'UPLOAD_FAILED');
  }
  if (response) {
    return new ApiError(
      'Media storage rejected the upload. Please try again.',
      response.status,
      'UPLOAD_FAILED',
    );
  }
  return normalizeApiError(error);
}

async function requestAuthorization(
  file: File,
  purpose: UploadPurpose,
  signal?: AbortSignal,
): Promise<UploadAuthorization> {
  const response = await apiClient.post<ApiEnvelope<UploadAuthorization>>(
    '/uploads/authorize',
    {
      filename: file.name,
      contentType: file.type || 'application/octet-stream',
      size: file.size,
      purpose,
    },
    { signal },
  );
  return unwrap(response);
}

async function postChunk(
  file: File,
  authorization: UploadAuthorization,
  uploadId: string,
  start: number,
  end: number,
  chunked: boolean,
  options: UploadOptions,
): Promise<CloudinaryUploadResult> {
  const total = file.size;
  const formData = new FormData();
  Object.entries(authorization.fields).forEach(([key, value]) => formData.append(key, value));
  formData.append('file', chunked ? file.slice(start, end) : file, file.name);

  const headers: Record<string, string> = {};
  if (chunked) {
    headers['X-Unique-Upload-Id'] = uploadId;
    headers['Content-Range'] = `bytes ${start}-${end - 1}/${total}`;
  }

  const response = await axios.post<CloudinaryUploadResult>(authorization.uploadUrl, formData, {
    headers,
    signal: options.signal,
    // Large uploads must not be killed by a request timeout.
    timeout: 0,
    onUploadProgress: (event: AxiosProgressEvent) => {
      if (!options.onProgress) return;
      const loaded = Math.min(event.loaded, end - start);
      options.onProgress(Math.round(((start + loaded) / Math.max(total, 1)) * 100));
    },
  });

  return response.data;
}

async function uploadWithAuthorization(
  file: File,
  authorization: UploadAuthorization,
  options: UploadOptions = {},
): Promise<UploadedAsset> {
  const chunkSize = authorization.chunkSizeBytes || DEFAULT_CHUNK_BYTES;
  const chunked = file.size > chunkSize;
  const chunks = Math.max(1, Math.ceil(file.size / chunkSize));
  const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  let result: CloudinaryUploadResult | null = null;

  for (let index = 0; index < chunks; index += 1) {
    const start = index * chunkSize;
    const end = Math.min(start + chunkSize, file.size);

    try {
      result = await postChunk(file, authorization, uploadId, start, end, chunked, options);
    } catch (error) {
      if (isCanceled(error)) throw error;
      throw uploadFailure(error, authorization.maxMb);
    }

    options.onProgress?.(Math.round((end / Math.max(file.size, 1)) * 100));
  }

  if (!result?.public_id) {
    throw new ApiError(
      'Media storage did not confirm this upload. Please try again.',
      502,
      'UPLOAD_INCOMPLETE',
    );
  }

  const response = await apiClient.post<ApiEnvelope<UploadResponse>>(
    '/uploads/complete',
    {
      publicId: result.public_id,
      resourceType: result.resource_type === 'video' ? 'video' : authorization.resourceType,
      purpose: authorization.purpose,
    },
    { signal: options.signal },
  );

  return unwrap(response).asset;
}

async function uploadDirect(
  file: File,
  purpose: UploadPurpose,
  options: UploadOptions = {},
): Promise<UploadedAsset> {
  const authorization = await requestAuthorization(file, purpose, options.signal);

  if (file.size > authorization.maxBytes) {
    throw new ApiError(
      `That file is ${formatMb(file.size)} MB. The maximum for this upload is ${authorization.maxMb} MB.`,
      413,
      'FILE_TOO_LARGE',
    );
  }

  return uploadWithAuthorization(file, authorization, options);
}

export const uploadsService = {
  /** Uploads an image or video that will be attached to a post. */
  async uploadImage(file: File, options: UploadOptions = {}): Promise<UploadedAsset> {
    return uploadDirect(file, 'post', options);
  },

  /** Uploads a profile picture. The backend stores it as an avatar, not post media. */
  async uploadAvatar(file: File, options: UploadOptions = {}): Promise<UploadedAsset> {
    return uploadDirect(file, 'avatar', options);
  },

  /** Uploads a reel video. The backend verifies duration from Cloudinary. */
  async uploadReel(file: File, options: UploadOptions = {}): Promise<UploadedAsset> {
    return uploadDirect(file, 'reel', options);
  },

  /** Uploads story media. The backend enforces the 60s video limit. */
  async uploadStory(file: File, options: UploadOptions = {}): Promise<UploadedAsset> {
    return uploadDirect(file, 'story', options);
  },

  /** Uploads a recorded voice note. The backend verifies duration and ownership. */
  async uploadVoice(file: File, options: UploadOptions = {}): Promise<UploadedAsset> {
    return uploadDirect(file, 'voice', options);
  },

  authorizeUpload(file: File, purpose: UploadPurpose = 'post'): Promise<UploadAuthorization> {
    return requestAuthorization(file, purpose);
  },

  uploadWithAuthorization,
};
