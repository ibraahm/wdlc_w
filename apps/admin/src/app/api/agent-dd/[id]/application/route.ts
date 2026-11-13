import { NextRequest } from 'next/server';
import { proxyDownload } from '@/lib/proxy';

/** The agent's one-page application PDF. */
export function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  return proxyDownload(`/admin/agent-dd/${encodeURIComponent(params.id)}/application.pdf`, {
    what: 'Export',
    contentType: 'application/pdf',
    filename: `application-${params.id}.pdf`,
  });
}
