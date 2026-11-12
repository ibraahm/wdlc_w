// The web app's only door to the backend API. Every server-side read goes
// through fetchJson so a failing or mis-addressed request leaves a log line
// instead of silently turning into the fallback.
//
// No runtime imports: the edge middleware (lib/maintenance.ts) loads this too.

/** Backend API base. next.config.mjs supplies the local default, so it is always set. */
export const API_BASE = process.env.API_URL as string;

export const backendUrl = (path: string) => `${API_BASE}${path}`;

export function logBackendFailure(path: string, reason: unknown): void {
  console.error(`[backend] ${path} failed: ${reason instanceof Error ? reason.message : String(reason)}`);
}

type FetchJsonOptions<T> = {
  /** Returned when the request fails or the backend answers with an error. */
  fallback: T;
  /** ISR lifetime in seconds. */
  revalidate: number;
  /** Cache tags, so the admin can refresh the data at once via /api/revalidate. */
  tags?: string[];
  /** A 404 is an ordinary answer (a by-slug lookup for something that may not exist): no log. */
  missingOk?: boolean;
};

export async function fetchJson<T>(path: string, { fallback, revalidate, tags, missingOk }: FetchJsonOptions<T>): Promise<T> {
  try {
    const res = await fetch(backendUrl(path), { next: { revalidate, ...(tags ? { tags } : {}) } });
    if (!res.ok) {
      if (!(missingOk && res.status === 404)) logBackendFailure(path, `HTTP ${res.status}`);
      return fallback;
    }
    return (await res.json()) as T;
  } catch (err) {
    logBackendFailure(path, err);
    return fallback;
  }
}
