/**
 * Thin fetch wrapper for the EPDEMA API.
 *
 * - Always credentialed (so Better Auth session cookie travels)
 * - Throws on non-2xx with a structured Error
 * - Returns JSON or null for 204
 *
 * In Phase 5.5 this will be replaced by the OpenAPI-generated client.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export interface ApiErrorBody {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string[]>;
  /** Phase 5.7·B — same value as the api's `x-request-id` response header,
   *  echoed in the problem-details body so beta users can copy-paste it. */
  requestId?: string;
}

export class ApiError extends Error {
  status: number;
  body?: ApiErrorBody;
  /** Phase 5.7·B — Set from the api's `x-request-id` response header
   *  (falls back to the value the api echoed inside the problem body). */
  requestId?: string;

  constructor(message: string, status: number, body?: ApiErrorBody, requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
    this.requestId = requestId ?? body?.requestId;
  }
}

/** Generate a short, URL-safe request id for outbound calls. The api will
 *  honour this value via the `x-request-id` middleware as long as it matches
 *  `[A-Za-z0-9_-]{1,64}`; we stay well inside that envelope. */
function makeRequestId(): string {
  // crypto.randomUUID is in Edge + modern browsers. Strip hyphens to fit in
  // a smaller cookie/log box and prefix with "web-" so we can tell at a
  // glance whether a request started in the browser or elsewhere.
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `web-${crypto.randomUUID().replace(/-/g, '')}`;
  }
  return `web-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

export interface ApiOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

export async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options;
  const requestId = makeRequestId();

  const res = await fetch(`${API_URL}/api${path}`, {
    ...rest,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'x-request-id': requestId,
      ...headers,
    },
    body: body == null ? undefined : JSON.stringify(body),
  });

  if (res.status === 204) {
    return null as T;
  }

  const text = await res.text();
  const parsed = text ? (JSON.parse(text) as unknown) : null;

  if (!res.ok) {
    const errorBody = parsed as ApiErrorBody | null;
    throw new ApiError(
      errorBody?.title ?? errorBody?.detail ?? `HTTP ${res.status}`,
      res.status,
      errorBody ?? undefined,
      res.headers.get('x-request-id') ?? errorBody?.requestId ?? requestId,
    );
  }

  return parsed as T;
}

/**
 * Multipart upload helper. Use this for file uploads (logos, covers, anything
 * `@nestjs/platform-express`'s `FileInterceptor` consumes). Critical to NOT
 * set `Content-Type` here — the browser writes the multipart boundary itself
 * and a manual header would corrupt the body.
 */
export async function apiUpload<T = unknown>(
  path: string,
  formData: FormData,
  method: 'POST' | 'PUT' = 'POST',
): Promise<T> {
  const requestId = makeRequestId();
  const res = await fetch(`${API_URL}/api${path}`, {
    method,
    credentials: 'include',
    headers: { Accept: 'application/json', 'x-request-id': requestId },
    body: formData,
  });

  if (res.status === 204) return null as T;

  const text = await res.text();
  const parsed = text ? (JSON.parse(text) as unknown) : null;

  if (!res.ok) {
    const errorBody = parsed as ApiErrorBody | null;
    throw new ApiError(
      errorBody?.title ?? errorBody?.detail ?? `HTTP ${res.status}`,
      res.status,
      errorBody ?? undefined,
      res.headers.get('x-request-id') ?? errorBody?.requestId ?? requestId,
    );
  }

  return parsed as T;
}
