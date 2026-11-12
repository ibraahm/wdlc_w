import { NextRequest } from 'next/server';
import { proxyDownload } from '@/lib/proxy';

/** A single application's one-page PDF (works for applications without a DD file). */
export function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  return proxyDownload(`/admin/agent-applications/${encodeURIComponent(params.id)}/pdf`, {
    what: 'Export',
    contentType: 'application/pdf',
    filename: `application-${params.id}.pdf`,
  });
}
