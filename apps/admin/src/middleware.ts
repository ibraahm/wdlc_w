import { NextRequest, NextResponse } from 'next/server';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  USER_COOKIE,
  SESSION_COOKIES,
  parseUserCookie,
  refreshTokens,
  sessionCookies,
} from '@/lib/session';
import { PROTECTED_PREFIXES } from '@/lib/routes';

const PUBLIC_PATHS = ['/login', '/forgot-password', '/reset-password'];
const CHANGE_PASSWORD = '/change-password';

const under = (prefixes: readonly string[], pathname: string) =>
  prefixes.some((p) => pathname === p || pathname.startsWith(p + '/'));

function isTokenExpired(token: string): boolean {
  try {
    const [, payload] = token.split('.');
    const decoded = JSON.parse(Buffer.from(payload, 'base64').toString('utf8'));
    return typeof decoded.exp === 'number' && decoded.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const to = (path: string) => NextResponse.redirect(new URL(path, req.url));

  const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  const signedIn = !!accessToken && !isTokenExpired(accessToken);

  if (under(PUBLIC_PATHS, pathname) && signedIn) return to('/dashboard');
  if (pathname === '/') return to(signedIn ? '/dashboard' : '/login');
  if (!under(PROTECTED_PREFIXES, pathname)) return NextResponse.next();

  // An admin whose password was set by someone else must choose their own
  // before going anywhere else.
  const proceed = (mustChangePassword: boolean | undefined) =>
    mustChangePassword && !pathname.startsWith(CHANGE_PASSWORD) ? to(CHANGE_PASSWORD) : NextResponse.next();

  if (signedIn) return proceed(parseUserCookie(req.cookies.get(USER_COOKIE)?.value)?.mustChangePassword);

  if (refreshToken) {
    try {
      const result = await refreshTokens(refreshToken);
      const response = proceed(result.user?.mustChangePassword);
      for (const [name, value, options] of sessionCookies(result)) response.cookies.set(name, value, options);
      return response;
    } catch {
      // refresh rejected or backend unreachable - sign in again
    }
  }

  const response = to('/login');
  for (const name of SESSION_COOKIES) response.cookies.delete(name);
  return response;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
