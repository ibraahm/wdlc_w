// The one way server code talks to the backend API. Authenticated calls take
// the bearer token from the signed-in session themselves.
import { API_URL } from './env';
import { getSession } from './auth';

export const backendUrl = (path: string) => `${API_URL}${path}`;

export async function handleResponse<T>(res: Response): Promise<T> {
  if (res.ok) {
    const text = await res.text();
    if (!text) return undefined as unknown as T;
    return JSON.parse(text) as T;
  }
  let message = `Request failed: ${res.status}`;
  try {
    const json = await res.json();
    message = json.message || json.error || message;
  } catch {
    // body was not JSON - keep the status message
  }
  throw new Error(message);
}

export class NotAuthenticatedError extends Error {
  constructor() {
    super('Not authenticated');
  }
}

/** Raw authenticated fetch, for bodies that are not JSON (downloads, uploads). */
export async function backendFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const session = await getSession();
  if (!session) throw new NotAuthenticatedError();
  return fetch(backendUrl(path), {
    ...init,
    headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${session.accessToken}` },
  });
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  return handleResponse<T>(await backendFetch(path, json(method, body)));
}

export const backend = {
  get: <T>(path: string) => call<T>('GET', path),
  post: <T>(path: string, body?: unknown) => call<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => call<T>('PUT', path, body),
  patch: <T>(path: string, body?: unknown) => call<T>('PATCH', path, body),
  del: <T = void>(path: string) => call<T>('DELETE', path),
};

/** Unauthenticated POST, for the sign-in and password-reset endpoints. */
export async function publicPost<T>(path: string, body: unknown): Promise<T> {
  return handleResponse<T>(await fetch(backendUrl(path), json('POST', body)));
}

/** `?a=1&b=2` from the defined, non-empty entries ('' when there are none). */
export function query(params: Record<string, string | number | boolean | undefined | null>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '' && v !== false) qs.set(k, String(v));
  }
  return qs.size ? `?${qs}` : '';
}
