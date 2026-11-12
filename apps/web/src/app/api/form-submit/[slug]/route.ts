import type { NextRequest } from 'next/server';
import { proxyPost } from '@/lib/backend-proxy';

/** Submissions to a CMS-built form (contact, claim, support, ...). */
export const POST = (req: NextRequest, { params }: { params: { slug: string } }) =>
  proxyPost(req, `/cms/forms/${encodeURIComponent(params.slug)}/submit`);
