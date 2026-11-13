import type { NextRequest } from 'next/server';
import { proxyPost } from '@/lib/backend-proxy';

export const POST = (req: NextRequest) => proxyPost(req, '/agents/tellers/apply');
