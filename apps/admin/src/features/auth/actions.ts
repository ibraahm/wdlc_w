'use server';

import { redirect } from 'next/navigation';
import { fail, runAction, runActionWithResult, type ActionResult } from '@/lib/action';
import { ADMIN_URL } from '@/lib/env';
import { landingPath, paths } from '@/lib/routes';
import type { AuthResult } from '@/lib/session';
import {
  setSessionCookies,
  clearSessionCookies,
  clearMustChangePassword,
  setMfaTicket,
  getMfaTicket,
  clearMfaTicket,
} from '@/lib/auth';
import {
  apiLogin,
  apiGoogleLogin,
  apiLoginMfa,
  apiEnrollSetup,
  apiEnrollConfirm,
  apiForgotPassword,
  apiResetPassword,
  apiChangePassword,
} from './api';
import { ADMIN_PASSWORD_MIN_LENGTH, ADMIN_PASSWORD_TOO_SHORT } from './password';
import type { MfaStage, MfaStepUp } from './types';
import { HV_ANSWER_FIELD, HV_TOKEN_FIELD, humanVerificationFields } from '@wdlc/shared/human-verification/challenge';

const SIGN_IN_AGAIN = 'Your sign-in session expired. Please sign in again.';

const text = (formData: FormData, name: string) => formData.get(name) as string;

const humanVerification = (formData: FormData) =>
  humanVerificationFields(text(formData, HV_TOKEN_FIELD) || undefined, text(formData, HV_ANSWER_FIELD) || undefined);

/** First sign-in step: stores the step-up ticket and says which screen comes next. */
function beginStepUp(firstStep: () => Promise<MfaStepUp>): Promise<ActionResult<MfaStage>> {
  return runActionWithResult<MfaStage>(async () => {
    const result = await firstStep();
    await setMfaTicket(result.ticket);
    return 'mfaRequired' in result ? 'mfa' : 'enroll';
  });
}

/** Second sign-in step: on success the session starts and the browser is redirected. */
async function finishLogin(secondStep: (ticket: string) => Promise<AuthResult>): Promise<ActionResult> {
  const ticket = getMfaTicket();
  if (!ticket) return fail(SIGN_IN_AGAIN);
  const result = await runActionWithResult(async () => {
    const session = await secondStep(ticket);
    await setSessionCookies(session);
    await clearMfaTicket();
    return landingPath(session.user);
  });
  if (!result.ok) return result;
  redirect(result.data);
}

export async function loginAction(formData: FormData) {
  return beginStepUp(() => apiLogin(text(formData, 'email'), text(formData, 'password'), humanVerification(formData)));
}

export async function googleLoginAction(credential: string) {
  if (!credential) return fail('Missing Google credential.');
  return beginStepUp(() => apiGoogleLogin(credential));
}

export async function mfaLoginAction(code: string) {
  return finishLogin((ticket) => apiLoginMfa(ticket, code));
}

export async function enrollSetupAction() {
  const ticket = getMfaTicket();
  if (!ticket) return fail(SIGN_IN_AGAIN);
  return runActionWithResult(() => apiEnrollSetup(ticket));
}

export async function enrollConfirmAction(code: string) {
  return finishLogin((ticket) => apiEnrollConfirm(ticket, code));
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookies();
  // Redirect to the configured public login URL when set, so a server-action
  // redirect behind a proxy can't fall back to localhost:port; relative path
  // is used for local dev.
  redirect(`${ADMIN_URL}${paths.login}`);
}

export async function forgotPasswordAction(formData: FormData) {
  return runAction(() => apiForgotPassword(text(formData, 'email'), humanVerification(formData)));
}

export async function resetPasswordAction(formData: FormData) {
  const newPassword = text(formData, 'newPassword');
  if (newPassword !== text(formData, 'confirmPassword')) return fail('Passwords do not match');
  if (newPassword.length < ADMIN_PASSWORD_MIN_LENGTH) return fail(ADMIN_PASSWORD_TOO_SHORT);
  return runAction(() => apiResetPassword(text(formData, 'token'), newPassword));
}

export async function changePasswordAction(formData: FormData) {
  const currentPassword = text(formData, 'currentPassword');
  const newPassword = text(formData, 'newPassword');
  if (!currentPassword || !newPassword) return fail('Both fields are required');
  if (newPassword.length < ADMIN_PASSWORD_MIN_LENGTH) return fail(ADMIN_PASSWORD_TOO_SHORT);
  if (newPassword === currentPassword) return fail('New password must be different');
  return runAction(async () => {
    await apiChangePassword(currentPassword, newPassword);
    await clearMustChangePassword();
  });
}
