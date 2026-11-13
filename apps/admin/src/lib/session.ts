// Session cookies and the token refresh call, shared by the server (lib/auth)
// and the edge middleware. Keep this file free of Node-only imports.
import { API_URL, IS_PROD } from './env';

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  active?: boolean;
  mustChangePassword?: boolean;
  regionalOfficeId?: string | null;
};

export type AuthResult = {
  accessToken: string;
  refreshToken: string;
  user: AdminUser;
};

export const ACCESS_COOKIE = 'aat';
export const REFRESH_COOKIE = 'art';
export const USER_COOKIE = 'auser';
export const SESSION_COOKIES = [ACCESS_COOKIE, REFRESH_COOKIE, USER_COOKIE] as const;

const ACCESS_MAX_AGE = 900; // 15 min, the access token's lifetime
const REFRESH_MAX_AGE = 604800; // 7 days, the refresh token's lifetime

export const COOKIE_BASE = { httpOnly: true, secure: IS_PROD, path: '/' } as const;

type CookieEntry = [name: string, value: string, options: typeof COOKIE_BASE & { sameSite: 'lax'; maxAge: number }];

export function userCookie(user: AdminUser): CookieEntry {
  return [USER_COOKIE, JSON.stringify(user), { ...COOKIE_BASE, sameSite: 'lax', maxAge: ACCESS_MAX_AGE }];
}

export function sessionCookies(result: AuthResult): CookieEntry[] {
  return [
    [ACCESS_COOKIE, result.accessToken, { ...COOKIE_BASE, sameSite: 'lax', maxAge: ACCESS_MAX_AGE }],
    [REFRESH_COOKIE, result.refreshToken, { ...COOKIE_BASE, sameSite: 'lax', maxAge: REFRESH_MAX_AGE }],
    userCookie(result.user),
  ];
}

export function parseUserCookie(raw: string | undefined): AdminUser | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AdminUser;
  } catch {
    return null;
  }
}

export async function refreshTokens(refreshToken: string): Promise<AuthResult> {
  const res = await fetch(`${API_URL}/admin/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (!res.ok) throw new Error(`Refresh failed: ${res.status}`);
  return (await res.json()) as AuthResult;
}
