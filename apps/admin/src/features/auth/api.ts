import { backend, publicPost } from '@/lib/backend';
import type { AuthResult } from '@/lib/session';
import type { HumanVerificationFields as HumanVerification } from '@wdlc/shared/human-verification/challenge';
import type { MfaStepUp } from './types';

export const apiLogin = (email: string, password: string, verification?: HumanVerification) =>
  publicPost<MfaStepUp>('/admin/auth/login', { email, password, ...verification });

export const apiGoogleLogin = (credential: string) => publicPost<MfaStepUp>('/admin/auth/google', { credential });

export const apiLoginMfa = (ticket: string, code: string) =>
  publicPost<AuthResult>('/admin/auth/login/mfa', { ticket, code });

export const apiEnrollSetup = (ticket: string) =>
  publicPost<{ secret: string; otpauthUrl: string }>('/admin/auth/login/enroll/setup', { ticket });

export const apiEnrollConfirm = (ticket: string, code: string) =>
  publicPost<AuthResult>('/admin/auth/login/enroll/confirm', { ticket, code });

export const apiGetMfaStatus = () => backend.get<{ enabled: boolean }>('/admin/auth/2fa/status');

export const apiForgotPassword = (email: string, verification?: HumanVerification) =>
  publicPost<{ ok: boolean }>('/admin/auth/forgot-password', { email, ...verification });

export const apiResetPassword = (token: string, newPassword: string) =>
  publicPost<{ ok: boolean }>('/admin/auth/reset-password', { token, newPassword });

export const apiChangePassword = (currentPassword: string, newPassword: string) =>
  backend.post<{ ok: boolean }>('/admin/auth/change-password', { currentPassword, newPassword });
