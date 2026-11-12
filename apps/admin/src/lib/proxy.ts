import { NextResponse } from 'next/server';
import { backendFetch, NotAuthenticatedError } from './backend';

type DownloadOptions = {
  /** Names the failure, as in "Export failed (404)". */
  what: 'Export' | 'Preview';
  /** Fixed content type; when omitted the backend's own is passed through. */
  contentType?: string;
  filename: string;
  /** Show in the browser under `filename` instead of downloading under the backend's file name. */
  inline?: boolean;
  init?: RequestInit;
};

/** The response for a request that arrived without a session; anything else is rethrown. */
export function unauthenticated(err: unknown): NextResponse {
  if (err instanceof NotAuthenticatedError) return NextResponse.json({ error: err.message }, { status: 401 });
  throw err;
}

/**
 * Relays a file from the backend to the browser. A plain link can't carry the
 * bearer token, so downloads go through an admin route handler instead.
 */
export async function proxyDownload(path: string, { what, contentType, filename, inline, init }: DownloadOptions) {
  let res: Response;
  try {
    res = await backendFetch(path, { cache: 'no-store', ...init });
  } catch (err) {
    return unauthenticated(err);
  }
  if (!res.ok) return NextResponse.json({ error: `${what} failed (${res.status})` }, { status: res.status });
  return new NextResponse(Buffer.from(await res.arrayBuffer()), {
    status: 200,
    headers: {
      'Content-Type': contentType ?? res.headers.get('content-type') ?? 'application/octet-stream',
      'Content-Disposition': inline
        ? `inline; filename="${filename}"`
        : res.headers.get('content-disposition') ?? `attachment; filename="${filename}"`,
    },
  });
}
