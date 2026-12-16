import { ERROR_CODES, type ApiErrorBody, type ErrorCode } from '@challengeu/contracts';
import { clearToken, getToken } from '../auth/token-storage';
import { ApiError } from './api-error';

const BASE_URL = '/api';

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: QueryParams;
  signal?: AbortSignal;
}

let unauthorizedListener: (() => void) | null = null;

/** Called when an authenticated request gets a 401 (expired or revoked session). Returns an unsubscribe. */
export function onUnauthorized(listener: () => void): () => void {
  unauthorizedListener = listener;
  return () => {
    if (unauthorizedListener === listener) unauthorizedListener = null;
  };
}

function buildUrl(path: string, query?: QueryParams): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null) params.set(key, String(value));
  }
  const search = params.toString();
  return `${BASE_URL}${path}${search ? `?${search}` : ''}`;
}

const isErrorCode = (value: unknown): value is ErrorCode =>
  typeof value === 'string' && (ERROR_CODES as readonly string[]).includes(value);

async function toApiError(response: Response): Promise<ApiError> {
  let body: Partial<ApiErrorBody> = {};
  try {
    body = (await response.json()) as Partial<ApiErrorBody>;
  } catch {
    // not JSON (e.g. proxy error page)
  }
  const code = isErrorCode(body.code) ? body.code : 'INTERNAL_ERROR';
  const message = typeof body.message === 'string' ? body.message : response.statusText || 'Request failed';
  return new ApiError(response.status, code, message, body.details);
}

/** JSON request to the backend, with the session's bearer token. Rejects with ApiError. */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'INTERNAL_ERROR', 'Cannot reach the server. Check your connection and try again.');
  }

  if (!response.ok) {
    // Only a request that carried a session can "expire" (a failed login is also a 401).
    if (response.status === 401 && token) {
      clearToken();
      unauthorizedListener?.();
    }
    throw await toApiError(response);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
