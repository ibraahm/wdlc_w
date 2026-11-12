import { NextRequest } from 'next/server';
import { query } from '@/lib/backend';
import { proxyDownload } from '@/lib/proxy';

const FILTERS = ['courseId', 'branchCode', 'state', 'from', 'to', 'passedOnly'];

/** Training evidence export, as PDF unless `?format=csv`. */
export function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const format = sp.get('format') === 'csv' ? 'csv' : 'pdf';
  const filters = Object.fromEntries(FILTERS.map((k) => [k, sp.get(k)]));
  return proxyDownload(`/admin/training/evidence.${format}${query(filters)}`, {
    what: 'Export',
    filename: `evidence.${format}`,
  });
}
