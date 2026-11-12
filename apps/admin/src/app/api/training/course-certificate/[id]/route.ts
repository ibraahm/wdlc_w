import { NextRequest } from 'next/server';
import { proxyDownload } from '@/lib/proxy';

/** A course's certificate rendered from its saved template and real title/category. */
export function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  return proxyDownload(`/admin/training/certificate/course/${encodeURIComponent(params.id)}/preview`, {
    what: 'Preview',
    contentType: 'application/pdf',
    filename: 'certificate-preview.pdf',
    inline: true,
  });
}
