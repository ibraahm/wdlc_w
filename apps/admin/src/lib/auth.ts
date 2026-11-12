import { cache } from 'react';
import { cookies } from 'next/headers';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  USER_COOKIE,
  SESSION_COOKIES,
  COOKIE_BASE,
  parseUserCookie,
  refreshTokens,
  sessionCookies,
  userCookie,
  type AdminUser,
  type AuthResult,
} from './session';

export type Session = {
  accessToken: string;
  user: AdminUser;
};

// Refresh tokens rotate on every use with reuse-detection on the backend. When
// several server components render concurrently and all find an expired access
// token, each would refresh with the SAME refresh token - the first rotates it,
// the rest present a now-revoked token and trip reuse-detection, logging the
// user out. Collapse concurrent refreshes for a given token into a single
// in-flight promise so only one rotation happens per request burst.
const inFlight = new Map<string, Promise<AuthResult>>();

function dedupedRefresh(token: string): Promise<AuthResult> {
  const existing = inFlight.get(token);
  if (existing) return existing;
  const p = refreshTokens(token).finally(() => inFlight.delete(token));
  inFlight.set(token, p);
  return p;
}

// Memoised per render: a refreshed session can't be written back to cookies
// during render (see setSessionCookies), so a second lookup in the same render
// would otherwise refresh again with the already-rotated token.
export const getSession = cache(async (): Promise<Session | null> => {
  const cookieStore = cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  const user = parseUserCookie(cookieStore.get(USER_COOKIE)?.value);

  if (accessToken && user) return { accessToken, user };

  if (refreshToken) {
    try {
      const result = await dedupedRefresh(refreshToken);
      await setSessionCookies(result);
      return { accessToken: result.accessToken, user: result.user };
    } catch {
      await clearSessionCookies();
      return null;
    }
  }

  return null;
});

export async function setSessionCookies(result: AuthResult): Promise<void> {
  const cookieStore = cookies();
  // cookies() is read-only during page/layout render; only Server Actions and
  // Route Handlers may mutate it. getSession() runs in both contexts, so guard
  // the writes - a failed refresh-persist just means we refresh again next request.
  try {
    for (const [name, value, options] of sessionCookies(result)) cookieStore.set(name, value, options);
  } catch {
    // read-only cookie context (render) - ignore
  }
}

// After a forced password change, drop the flag from the session cookie so the
// middleware stops redirecting to /change-password for the rest of this session.
export async function clearMustChangePassword(): Promise<void> {
  const cookieStore = cookies();
  const user = parseUserCookie(cookieStore.get(USER_COOKIE)?.value);
  if (!user) return;
  cookieStore.set(...userCookie({ ...user, mustChangePassword: false }));
}

// The 2FA step-up ticket rides in its own httpOnly cookie between the password
// step and the code/enrollment step, so client JS never handles it.
const MFA_TICKET_COOKIE = 'amfa';
const MFA_TICKET_MAX_AGE = 600; // matches the backend's 10-minute ticket

export async function setMfaTicket(ticket: string): Promise<void> {
  cookies().set(MFA_TICKET_COOKIE, ticket, { ...COOKIE_BASE, sameSite: 'strict', maxAge: MFA_TICKET_MAX_AGE });
}

export function getMfaTicket(): string | undefined {
  return cookies().get(MFA_TICKET_COOKIE)?.value;
}

export async function clearMfaTicket(): Promise<void> {
  try {
    cookies().delete(MFA_TICKET_COOKIE);
  } catch {
    // read-only cookie context (render) - ignore
  }
}

export async function clearSessionCookies(): Promise<void> {
  const cookieStore = cookies();
  try {
    for (const name of SESSION_COOKIES) cookieStore.delete(name);
  } catch {
    // read-only cookie context (render) - ignore
  }
}
