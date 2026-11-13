import { NextRequest, NextResponse } from 'next/server';
import { backendFetch } from '@/lib/backend';
import { unauthenticated } from '@/lib/proxy';

// Spreadsheet import of agent locations. A route handler rather than a server
// action because server actions cap the request body at 1 MB.
export async function POST(req: NextRequest) {
  let res: Response;
  try {
    res = await backendFetch('/admin/locations/import', { method: 'POST', body: await req.formData() });
  } catch (err) {
    return unauthenticated(err);
  }
  return new NextResponse(await res.text(), {
    status: res.status,
    headers: { 'Content-Type': res.headers.get('content-type') ?? 'application/json' },
  });
}
