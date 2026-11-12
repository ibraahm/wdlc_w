import { NextRequest, NextResponse } from 'next/server';
import { backendUrl, logBackendFailure } from './backend';
import { clientIp } from './client-ip';

// Public form submissions go browser -> this app's /api route -> backend, so
// the browser never has to reach the backend directly (the API binds to
// 127.0.0.1 and isn't publicly exposed).

/**
 * The one error body every form proxy returns. `source` tells the form whether
 * `error` is the backend's own reason for rejecting the submission or this
 * proxy reporting that it could not deliver it.
 */
export type ProxyError = { error: string; source: 'backend' | 'proxy' };

const fail = (error: string, source: ProxyError['source'], status: number) =>
  NextResponse.json({ error, source } satisfies ProxyError, { status });

/**
 * Headers that carry the visitor's real IP across the proxy hop. Without them
 * the backend sees every visitor as this server: one shared rate-limit bucket,
 * and 127.0.0.1 on submission and e-signature records.
 */
export function clientIpHeaders(req: NextRequest): Record<string, string> {
  const ip = clientIp(req);
  return ip ? { 'x-forwarded-for': ip, 'x-real-ip': ip } : {};
}

/** Forward a JSON POST to the backend and relay its JSON answer. */
export async function proxyPost(req: NextRequest, path: string): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail('Invalid request body', 'proxy', 400);
  }

  // The browser's user-agent goes along with the IP so an e-signature records
  // the signer's actual browser, not "node".
  const ua = req.headers.get('user-agent');
  try {
    const res = await fetch(backendUrl(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...clientIpHeaders(req), ...(ua ? { 'user-agent': ua } : {}) },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    let data: Record<string, unknown> = {};
    try { data = text ? JSON.parse(text) : {}; } catch { logBackendFailure(path, `non-JSON response (HTTP ${res.status})`); }
    if (!res.ok) {
      const message = Array.isArray(data.message) ? data.message.join('; ') : data.message || data.error || 'Submission failed';
      return fail(String(message), 'backend', res.status);
    }
    return NextResponse.json(data);
  } catch (err) {
    logBackendFailure(path, err);
    return fail('Service temporarily unavailable. Please try again later.', 'proxy', 503);
  }
}
