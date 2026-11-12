import { NextRequest } from 'next/server';
import { proxyDownload } from '@/lib/proxy';

/** The branded Agent DD File PDF. */
export function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  return proxyDownload(`/admin/agent-dd/${encodeURIComponent(params.id)}/pdf`, {
    what: 'Export',
    contentType: 'application/pdf',
    filename: `dd-file-${params.id}.pdf`,
  });
}
