import { NextRequest } from 'next/server';
import { proxyDownload } from '@/lib/proxy';

/** Excel export of the application queue; `?archived=true` exports the archived view. */
export function GET(req: NextRequest) {
  const archived = req.nextUrl.searchParams.get('archived') === 'true';
  return proxyDownload(`/admin/agent-applications/export.xlsx${archived ? '?archived=true' : ''}`, {
    what: 'Export',
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    filename: 'agent-applications.xlsx',
  });
}
