import { redirect } from 'next/navigation';
import { getSession, type Session } from './auth';

/** The signed-in session, for a page under (protected); sends anyone else to the login page. */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect('/login');
  return session;
}

export type Loaded<T> = { data: T; error: '' } | { data: null; error: string };

/** Loads a page's data; a failure comes back as a message to show in place of the content. */
export async function load<T>(fn: () => Promise<T>): Promise<Loaded<T>> {
  try {
    return { data: await fn(), error: '' };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Failed to load' };
  }
}
