import { NextRequest } from 'next/server';
import { proxyDownload } from '@/lib/proxy';

/** A certificate rendered from the posted (possibly unsaved) template and layout. */
export async function POST(req: NextRequest) {
  return proxyDownload('/admin/training/certificate/preview', {
    what: 'Preview',
    contentType: 'application/pdf',
    filename: 'certificate-preview.pdf',
    inline: true,
    init: { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: await req.text() },
  });
}
