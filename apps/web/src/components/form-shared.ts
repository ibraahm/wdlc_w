import type { ProxyError } from '@/lib/backend-proxy';

export const inputCls = 'input';

type SubmitResult =
  | { ok: true }
  /** `error` is the backend's own reason when it rejected the submission, else null. */
  | { ok: false; status: number; error: string | null; proxyError: string | null };

/** POST a form payload to one of this app's /api form proxies. Throws only on a network failure. */
export async function postForm(url: string, payload: unknown): Promise<SubmitResult> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (res.ok) return { ok: true };
  const body = (await res.json().catch(() => null)) as Partial<ProxyError> | null;
  const text = typeof body?.error === 'string' ? body.error : null;
  return { ok: false, status: res.status, error: body?.source === 'backend' ? text : null, proxyError: body?.source === 'proxy' ? text : null };
}
