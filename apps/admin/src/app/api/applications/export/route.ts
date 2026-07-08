import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

const API = process.env.API_URL || 'http://localhost:4000/api';

// Streams the Excel export of the application queue from the backend with the
// admin's bearer token attached. ?archived=true exports the archived view.
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const archived = req.nextUrl.searchParams.get('archived') === 'true';
  const res = await fetch(`${API}/admin/agent-applications/export.xlsx${archived ? '?archived=true' : ''}`, {
    headers: { Authorization: `Bearer ${session.accessToken}` },
    cache: 'no-store',
  });
  if (!res.ok) {
    return NextResponse.json({ error: `Export failed (${res.status})` }, { status: res.status });
  }
  const buf = Buffer.from(await res.arrayBuffer());
  return new NextResponse(buf, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': res.headers.get('content-disposition') ?? 'attachment; filename="agent-applications.xlsx"',
    },
  });
}
