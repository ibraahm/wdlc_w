import { NextResponse } from 'next/server';
import { NotAuthenticatedError } from './backend';

/** The response for a request that arrived without a session; anything else is rethrown. */
export function unauthenticated(err: unknown): NextResponse {
  if (err instanceof NotAuthenticatedError) return NextResponse.json({ error: err.message }, { status: 401 });
  throw err;
}
