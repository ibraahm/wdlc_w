import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { REVALIDATE_TOKEN_HEADER } from '@wdlc/shared/public-site/revalidation';
import { IS_PROD, REVALIDATE_SECRET } from '@/lib/env';

// Called by the admin app after a save, to refresh one tagged fetch (see the
// `tags` in lib/cms.ts) on the live site at once instead of after the ISR window.
export async function POST(req: NextRequest) {
  // Without a secret the endpoint is open, which is acceptable only in local dev.
  if (!REVALIDATE_SECRET && IS_PROD) {
    console.error('REVALIDATE_SECRET env var is not set - revalidation endpoint is disabled');
    return NextResponse.json({ error: 'Service unavailable' }, { status: 503 });
  }

  // Accept token only via header (not query param - query params leak to access logs)
  const token = req.headers.get(REVALIDATE_TOKEN_HEADER);
  if (REVALIDATE_SECRET && token !== REVALIDATE_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { tag } = await req.json().catch(() => ({})) as { tag?: string };
  if (!tag) return NextResponse.json({ error: 'tag is required' }, { status: 400 });

  revalidateTag(tag);
  return NextResponse.json({ revalidated: true, tag });
}
