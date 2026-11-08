'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import {
  apiLogin,
  apiLogout,
  apiForgotPassword,
  apiResetPassword,
  apiChangePassword,
  apiLoginMfa,
  apiEnrollSetup,
  apiEnrollConfirm,
  type MfaStepUp,
  type AuthResult,
  apiSetSetting,
  apiSetUserActive,
  apiResetUserMfa,
  apiToggleLocationActive,
  apiDeleteLocation,
  apiSetApplicationStatus,
  apiDeleteApplication,
  apiArchiveApplication,
  apiUnarchiveApplication,
  apiForceDeleteApplication,
  apiUpdateApplicationAddress,
  apiUpdateApplicationDetails,
  apiUpdateApplicant,
  type ApplicantFields,
  type ApplicationAddress,
  apiCreatePartner,
  apiUpdatePartner,
  apiDeletePartner,
  apiCreateNetworkCountry,
  apiUpdateNetworkCountry,
  apiDeleteNetworkCountry,
  apiCreateDDFile,
  apiUpdateDDDocument,
  apiAddDDSignature,
  apiUpdateDDSignature,
  apiDeleteDDSignature,
  apiSetDDStage,
  apiSetDDRisk,
  apiRecordDDReview,
  apiSetDDBranchCode,
  apiUpdateTellerApplication,
  apiResendBranchUserSetup,
  apiVerifyBranchUser,
  apiGenerateBranchUserPassword,
  apiSetSubmissionStatus,
  apiAddSubmissionNote,
  apiReplySubmission,
  apiArchiveSubmission,
  apiUnarchiveSubmission,
  apiDeleteSubmission,
  apiGetAuditLog,
  type AuditLogQuery,
  apiCreateNavItem,
  apiUpdateNavItem,
  apiDeleteNavItem,
  apiCreateCourse,
  apiUpdateCourse,
  apiCreateAssignment,
  apiUpdateAssignment,
  apiCreateException,
  apiDecideException,
  apiSaveCertificateConfig,
  apiSaveCourseCertConfig,
  apiResetCourseCertConfig,
  apiDeleteCourse,
  apiCreateResource,
  apiUpdateResource,
  apiDeleteResource,
  apiTrainingCompletions,
  apiGetCourse,
  apiCreateSection,
  apiUpdateSection,
  apiDeleteSection,
  apiCreateLesson,
  apiUpdateLesson,
  apiDeleteLesson,
  apiAdminSearch,
  apiCreateRegionalOffice,
  apiUpdateRegionalOffice,
  apiDeleteRegionalOffice,
  apiInviteUser,
  apiGoogleLogin,
  apiGetOfficeRequest,
  apiUpdateOfficeRequest,
  apiOfficeRequestMessage,
  apiListRiskAssessments,
  apiCreateRiskAssessment,
} from './api';
import type { Partner, NetworkCountry, NavItemInput, CourseInput, ResourceInput, Completion, CourseWithCurriculum, SectionInput, LessonInput, SearchResult, RegionalOfficeInput, OfficeRequest, RiskAssessment, RiskFactor, AssignmentInput, ExceptionInput, CertLayout } from './api';
import {
  getSession,
  setSessionCookies,
  clearSessionCookies,
  clearMustChangePassword,
  setMfaTicket,
  getMfaTicket,
  clearMfaTicket,
} from './auth';

// ---------------------------------------------------------------------------
// Auth actions
// ---------------------------------------------------------------------------

export type MfaStage = 'mfa' | 'enroll';
type StepUpResult = { error?: string; stage?: MfaStage };

const errMsg = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

// Shared frame for the authenticated `{ ok, error }` actions below: resolve the
// admin session, run `work` with its access token, revalidate the listed admin
// paths, and normalise anything thrown into `{ ok: false, error }` using
// `fallback` when the error carries no message. `work` returns the full success
// payload itself (`{ ok: true }`, `{ ok: true, id }`, ...) so each action keeps
// its exact response shape and nothing from the API response leaks by accident.
async function withSession<T>(
  fallback: string,
  revalidate: string[],
  work: (token: string) => Promise<T>,
): Promise<T | { ok: false; error: string }> {
  const session = await getSession();
  if (!session) return { ok: false, error: 'Not authenticated' };
  try {
    const result = await work(session.accessToken);
    revalidate.forEach((p) => revalidatePath(p));
    return result;
  } catch (err) {
    return { ok: false, error: errMsg(err, fallback) };
  }
}

async function beginStepUp(result: MfaStepUp): Promise<StepUpResult> {
  await setMfaTicket(result.ticket);
  return { stage: 'mfaRequired' in result ? 'mfa' : 'enroll' };
}

async function finishLogin(result: AuthResult): Promise<never> {
  await clearMfaTicket();
  await setSessionCookies(result.accessToken, result.refreshToken, result.user);
  redirect('/dashboard');
}

export async function loginAction(formData: FormData): Promise<StepUpResult> {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const humanVerificationToken = (formData.get('humanVerificationToken') as string) || undefined;
  const humanVerificationAnswer = (formData.get('humanVerificationAnswer') as string) || undefined;
  try {
    return await beginStepUp(await apiLogin(email, password, { humanVerificationToken, humanVerificationAnswer }));
  } catch (err) {
    return { error: errMsg(err, 'Login failed') };
  }
}

const SIGN_IN_AGAIN = 'Your sign-in session expired. Please sign in again.';

export async function mfaLoginAction(code: string): Promise<{ error?: string }> {
  const ticket = getMfaTicket();
  if (!ticket) return { error: SIGN_IN_AGAIN };
  let result: AuthResult;
  try {
    result = await apiLoginMfa(ticket, code);
  } catch (err) {
    return { error: errMsg(err, 'Verification failed') };
  }
  return finishLogin(result);
}

export async function enrollSetupAction(): Promise<{ secret?: string; otpauthUrl?: string; error?: string }> {
  const ticket = getMfaTicket();
  if (!ticket) return { error: SIGN_IN_AGAIN };
  try {
    return await apiEnrollSetup(ticket);
  } catch (err) {
    return { error: errMsg(err, 'Setup failed') };
  }
}

export async function enrollConfirmAction(code: string): Promise<{ error?: string }> {
  const ticket = getMfaTicket();
  if (!ticket) return { error: SIGN_IN_AGAIN };
  let result: AuthResult;
  try {
    result = await apiEnrollConfirm(ticket, code);
  } catch (err) {
    return { error: errMsg(err, 'Verification failed') };
  }
  return finishLogin(result);
}

export async function logoutAction(): Promise<void> {
  const session = await getSession();
  if (session) {
    try {
      // We don't have the refresh token here but we can still clear cookies
      await clearSessionCookies();
    } catch {
      await clearSessionCookies();
    }
  } else {
    await clearSessionCookies();
  }
  // Redirect to the configured public login URL when set, so a server-action
  // redirect behind a proxy can't fall back to localhost:port; relative path
  // is used for local dev.
  const base = process.env.NEXT_PUBLIC_ADMIN_URL?.replace(/\/+$/, '');
  redirect(base ? `${base}/login` : '/login');
}

export async function forgotPasswordAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const email = formData.get('email') as string;
  const humanVerificationToken = (formData.get('humanVerificationToken') as string) || undefined;
  const humanVerificationAnswer = (formData.get('humanVerificationAnswer') as string) || undefined;
  try {
    await apiForgotPassword(email, { humanVerificationToken, humanVerificationAnswer });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errMsg(err, 'Request failed') };
  }
}

export async function resetPasswordAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const token = formData.get('token') as string;
  const newPassword = formData.get('newPassword') as string;
  const confirmPassword = formData.get('confirmPassword') as string;

  if (newPassword !== confirmPassword) {
    return { ok: false, error: 'Passwords do not match' };
  }

  try {
    await apiResetPassword(token, newPassword);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errMsg(err, 'Reset failed') };
  }
}

export async function changePasswordAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const session = await getSession();
  if (!session) return { ok: false, error: 'Not authenticated' };

  const currentPassword = formData.get('currentPassword') as string;
  const newPassword = formData.get('newPassword') as string;
  if (!currentPassword || !newPassword) return { ok: false, error: 'Both fields are required' };
  if (newPassword.length < 12) return { ok: false, error: 'New password must be at least 12 characters' };
  if (newPassword === currentPassword) return { ok: false, error: 'New password must be different' };

  try {
    await apiChangePassword(session.accessToken, currentPassword, newPassword);
    // Clear the "must change password" flag in the session cookie so the
    // forced-change redirect stops immediately.
    await clearMustChangePassword();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errMsg(err, 'Change password failed') };
  }
}

// ---------------------------------------------------------------------------
// Settings actions
// ---------------------------------------------------------------------------

// The public website is a separate Next app, so revalidatePath here only
// refreshes the admin. Ping the web app's revalidate webhook so admin-driven
// public changes appear on the live site immediately instead of waiting on its
// 60s ISR cache. The `tag` selects which tagged fetch to bust:
//   'cms-settings' - announcement banner, maintenance mode, feature flags, footer
//   'cms-network'  - network map, Send Money widget, hub, and corridor pages
// Best-effort: if the web URL/secret isn't configured, we silently fall back to
// the 60s behavior rather than failing the action.
async function revalidatePublicSite(tag: 'cms-settings' | 'cms-network'): Promise<void> {
  const base = process.env.WEB_URL || process.env.NEXT_PUBLIC_WEB_URL;
  if (!base) return;
  const secret = process.env.REVALIDATE_SECRET;
  try {
    await fetch(`${base.replace(/\/$/, '')}/api/revalidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(secret ? { 'x-revalidate-token': secret } : {}) },
      body: JSON.stringify({ tag }),
      cache: 'no-store',
    });
  } catch {
    /* best-effort - the web's own ISR revalidation still catches up */
  }
}

export async function saveSettingsAction(
  entries: { key: string; value: unknown }[],
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Save failed', [], async (token) => {
    await Promise.all(entries.map(({ key, value }) => apiSetSetting(token, key, value)));
    revalidatePath('/settings', 'layout');
    await revalidatePublicSite('cms-settings');
    return { ok: true };
  });
}

export async function addSettingAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  return withSession('Add failed', [], async (token) => {
    const key = formData.get('key') as string;
    const value = formData.get('value') as string;
    await apiSetSetting(token, key, value);
    revalidatePath('/settings', 'layout');
    return { ok: true };
  });
}

// ---------------------------------------------------------------------------
// User actions
// ---------------------------------------------------------------------------

export async function toggleLocationActiveAction(
  id: string,
  active: boolean,
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/agents'], async (token) => {
    await apiToggleLocationActive(token, id, active);
    return { ok: true };
  });
}

export async function deleteLocationAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', ['/agents'], async (token) => {
    await apiDeleteLocation(token, id);
    return { ok: true };
  });
}

export async function setApplicationStatusAction(
  id: string,
  status: string,
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/applications', '/agent-dd'], async (token) => {
    await apiSetApplicationStatus(token, id, status);
    return { ok: true };
  });
}

export async function deleteApplicationAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', ['/applications'], async (token) => {
    await apiDeleteApplication(token, id);
    return { ok: true };
  });
}

export async function archiveApplicationAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Archive failed', ['/applications', '/agent-dd'], async (token) => {
    await apiArchiveApplication(token, id);
    return { ok: true };
  });
}

export async function unarchiveApplicationAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Restore failed', ['/applications', '/agent-dd'], async (token) => {
    await apiUnarchiveApplication(token, id);
    return { ok: true };
  });
}

export async function forceDeleteApplicationAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', ['/applications', '/agent-dd'], async (token) => {
    await apiForceDeleteApplication(token, id);
    return { ok: true };
  });
}

export async function updateApplicantAction(
  id: string,
  fields: ApplicantFields,
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/applications', '/agent-dd'], async (token) => {
    await apiUpdateApplicant(token, id, fields);
    return { ok: true };
  });
}

export async function updateApplicationDetailsAction(
  id: string,
  details: { anticipatedDollarVolume?: string; totalLocations?: string; comments?: string },
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/applications', '/agent-dd'], async (token) => {
    await apiUpdateApplicationDetails(token, id, details);
    return { ok: true };
  });
}

export async function updateApplicationAddressAction(
  id: string,
  address: ApplicationAddress,
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/applications', '/agent-dd'], async (token) => {
    await apiUpdateApplicationAddress(token, id, address);
    return { ok: true };
  });
}

export async function setUserActiveAction(
  id: string,
  active: boolean,
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/users'], async (token) => {
    await apiSetUserActive(token, id, active);
    return { ok: true };
  });
}

export async function resetUserMfaAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Reset failed', [], async (token) => {
    await apiResetUserMfa(token, id);
    return { ok: true };
  });
}

// ---------------------------------------------------------------------------
// Partner actions
// ---------------------------------------------------------------------------

export async function createPartnerAction(
  data: Partial<Partner>,
): Promise<{ ok: boolean; id?: string; error?: string }> {
  return withSession('Create failed', ['/partners'], async (token) => {
    const partner = await apiCreatePartner(token, data);
    return { ok: true, id: partner.id };
  });
}

export async function updatePartnerAction(
  id: string,
  data: Partial<Partner>,
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/partners'], async (token) => {
    await apiUpdatePartner(token, id, data);
    return { ok: true };
  });
}

export async function deletePartnerAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', ['/partners'], async (token) => {
    await apiDeletePartner(token, id);
    return { ok: true };
  });
}

// ---------------------------------------------------------------------------
// Network country actions
// ---------------------------------------------------------------------------

export async function createNetworkCountryAction(
  data: Partial<NetworkCountry>,
): Promise<{ ok: boolean; id?: string; error?: string }> {
  return withSession('Create failed', [], async (token) => {
    const c = await apiCreateNetworkCountry(token, data);
    revalidatePath('/network');
    await revalidatePublicSite('cms-network');
    return { ok: true, id: c.id };
  });
}

export async function updateNetworkCountryAction(
  id: string,
  data: Partial<NetworkCountry>,
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', [], async (token) => {
    await apiUpdateNetworkCountry(token, id, data);
    revalidatePath('/network');
    await revalidatePublicSite('cms-network');
    return { ok: true };
  });
}

export async function deleteNetworkCountryAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', [], async (token) => {
    await apiDeleteNetworkCountry(token, id);
    revalidatePath('/network');
    await revalidatePublicSite('cms-network');
    return { ok: true };
  });
}

// ─── Agent Due Diligence ────────────────────────────────────────────────────
export async function createDDFileAction(data: {
  agentName: string;
  entityType?: string;
  states?: string;
  regionalOffice?: string;
  applicationId?: string;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  return withSession('Create failed', ['/agent-dd'], async (token) => {
    const file = await apiCreateDDFile(token, data);
    return { ok: true, id: file.id };
  });
}

export async function updateDDDocumentAction(
  fileId: string,
  code: string,
  data: { present?: boolean; expiry?: string | null; notes?: string; dropboxUrl?: string | null },
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', [`/agent-dd/${fileId}`], async (token) => {
    await apiUpdateDDDocument(token, fileId, code, data);
    return { ok: true };
  });
}

export async function addDDSignatureAction(
  fileId: string,
  data: { label: string; method?: string },
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Add failed', [`/agent-dd/${fileId}`], async (token) => {
    await apiAddDDSignature(token, fileId, data);
    return { ok: true };
  });
}

export async function updateDDSignatureAction(
  fileId: string,
  sigId: string,
  data: Partial<{ label: string; status: string; method: string | null; sentAt: string | null; signedAt: string | null; notes: string | null }>,
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', [`/agent-dd/${fileId}`], async (token) => {
    await apiUpdateDDSignature(token, sigId, data);
    return { ok: true };
  });
}

export async function deleteDDSignatureAction(
  fileId: string,
  sigId: string,
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', [`/agent-dd/${fileId}`], async (token) => {
    await apiDeleteDDSignature(token, sigId);
    return { ok: true };
  });
}

export async function setDDStageAction(id: string, stage: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', [`/agent-dd/${id}`, '/agent-dd'], async (token) => {
    await apiSetDDStage(token, id, stage);
    return { ok: true };
  });
}

export async function setDDRiskAction(id: string, riskRating: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', [`/agent-dd/${id}`], async (token) => {
    await apiSetDDRisk(token, id, riskRating);
    return { ok: true };
  });
}

export async function recordDDReviewAction(
  id: string,
  nextReviewDueAt?: string,
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', [`/agent-dd/${id}`], async (token) => {
    await apiRecordDDReview(token, id, nextReviewDueAt);
    return { ok: true };
  });
}

// ---------------------------------------------------------------------------
// News actions
// ---------------------------------------------------------------------------

export async function createNewsPostAction(data: import('./api').NewsPostInput): Promise<{ ok: boolean; error?: string }> {
  return withSession('Create failed', ['/news'], async (token) => {
    await import('./api').then((m) => m.apiCreateNewsPost(token, data));
    return { ok: true };
  });
}

export async function updateNewsPostAction(id: string, data: Partial<import('./api').NewsPostInput>): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/news'], async (token) => {
    await import('./api').then((m) => m.apiUpdateNewsPost(token, id, data));
    return { ok: true };
  });
}

export async function deleteNewsPostAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', ['/news'], async (token) => {
    await import('./api').then((m) => m.apiDeleteNewsPost(token, id));
    return { ok: true };
  });
}

// ---------------------------------------------------------------------------
// Navigation menu actions
// ---------------------------------------------------------------------------

export async function createNavItemAction(
  data: NavItemInput,
): Promise<{ ok: boolean; id?: string; error?: string }> {
  return withSession('Create failed', ['/navigation'], async (token) => {
    const item = await apiCreateNavItem(token, data);
    return { ok: true, id: item.id };
  });
}

export async function updateNavItemAction(
  id: string,
  data: Partial<NavItemInput>,
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/navigation'], async (token) => {
    await apiUpdateNavItem(token, id, data);
    return { ok: true };
  });
}

export async function deleteNavItemAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', ['/navigation'], async (token) => {
    await apiDeleteNavItem(token, id);
    return { ok: true };
  });
}

// ---------------------------------------------------------------------------
// Branch code + teller actions
// ---------------------------------------------------------------------------

export async function setDDBranchCodeAction(id: string, branchCode: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', [`/agent-dd/${id}`], async (token) => {
    await apiSetDDBranchCode(token, id, branchCode.trim().toLowerCase());
    return { ok: true };
  });
}

export async function updateTellerApplicationAction(
  id: string,
  data: { branchCode?: string; status?: string },
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/applications'], async (token) => {
    await apiUpdateTellerApplication(token, id, data);
    return { ok: true };
  });
}

// ---------------------------------------------------------------------------
// Website submission case management
// ---------------------------------------------------------------------------

function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function exportAuditCsvAction(
  filters: Omit<AuditLogQuery, 'take' | 'skip'>,
): Promise<{ ok: boolean; csv?: string; error?: string }> {
  return withSession('Export failed', [], async (token) => {
    const { items } = await apiGetAuditLog(token, { ...filters, take: 500, skip: 0 });
    const header = ['Time', 'Actor', 'Actor type', 'Action', 'Entity', 'Entity ID', 'IP'];
    const rows = items.map((e) => {
      const actor = e.admin?.email || (e.agent ? `${e.agent.firstName} ${e.agent.lastName}` : '') || 'system';
      return [e.createdAt, actor, e.actorType ?? '', e.action, e.entity ?? '', e.entityId ?? '', e.ip ?? ''].map(csvCell).join(',');
    });
    return { ok: true, csv: [header.join(','), ...rows].join('\n') };
  });
}

export async function setSubmissionStatusAction(submissionId: string, status: string, assignee?: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/submissions'], async (token) => {
    await apiSetSubmissionStatus(token, submissionId, status, assignee);
    return { ok: true };
  });
}

export async function archiveSubmissionAction(submissionId: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Archive failed', ['/submissions'], async (token) => {
    await apiArchiveSubmission(token, submissionId);
    return { ok: true };
  });
}

export async function unarchiveSubmissionAction(submissionId: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Restore failed', ['/submissions'], async (token) => {
    await apiUnarchiveSubmission(token, submissionId);
    return { ok: true };
  });
}

export async function deleteSubmissionAction(submissionId: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', ['/submissions'], async (token) => {
    await apiDeleteSubmission(token, submissionId);
    return { ok: true };
  });
}

// ── Bulk submission actions (loop the per-item API; cap to keep it sane) ──────
async function runBulk(
  ids: string[],
  fn: (token: string, id: string) => Promise<unknown>,
  revalidate: string[],
): Promise<{ ok: boolean; count?: number; error?: string }> {
  // Paths are revalidated inside `work` (not via withSession's list) so that
  // the empty / over-cap early returns still skip revalidation, as before.
  return withSession('Bulk action failed', [], async (token) => {
    if (!ids.length) return { ok: true, count: 0 };
    if (ids.length > 200) return { ok: false, error: 'Too many at once (max 200).' };
    const results = await Promise.allSettled(ids.map((id) => fn(token, id)));
    const failed = results.filter((r) => r.status === 'rejected').length;
    revalidate.forEach((p) => revalidatePath(p));
    if (failed) return { ok: false, count: ids.length - failed, error: `${failed} of ${ids.length} failed.` };
    return { ok: true, count: ids.length };
  });
}

export const bulkArchiveSubmissionsAction = (ids: string[]) => runBulk(ids, apiArchiveSubmission, ['/submissions']);
export const bulkUnarchiveSubmissionsAction = (ids: string[]) => runBulk(ids, apiUnarchiveSubmission, ['/submissions']);
export const bulkDeleteSubmissionsAction = (ids: string[]) => runBulk(ids, apiDeleteSubmission, ['/submissions']);
export const bulkArchiveApplicationsAction = (ids: string[]) => runBulk(ids, apiArchiveApplication, ['/applications', '/agent-dd']);
export const bulkUnarchiveApplicationsAction = (ids: string[]) => runBulk(ids, apiUnarchiveApplication, ['/applications', '/agent-dd']);

export async function addSubmissionNoteAction(submissionId: string, body: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Failed to add note', ['/submissions'], async (token) => {
    if (!body.trim()) return { ok: false, error: 'Note cannot be empty' };
    await apiAddSubmissionNote(token, submissionId, body.trim());
    return { ok: true };
  });
}

export async function replySubmissionAction(submissionId: string, subject: string, body: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Reply failed', ['/submissions'], async (token) => {
    if (!subject.trim() || !body.trim()) return { ok: false, error: 'Subject and message are required' };
    await apiReplySubmission(token, submissionId, subject.trim(), body.trim());
    return { ok: true };
  });
}

export async function resendBranchUserSetupAction(userId: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Resend failed', ['/branches'], async (token) => {
    await apiResendBranchUserSetup(token, userId);
    return { ok: true };
  });
}

export async function verifyBranchUserAction(userId: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Verify failed', ['/branches'], async (token) => {
    await apiVerifyBranchUser(token, userId);
    return { ok: true };
  });
}

export async function generateBranchUserPasswordAction(
  userId: string,
): Promise<{ ok: boolean; email?: string; password?: string; error?: string }> {
  return withSession('Could not generate password', ['/branches'], async (token) => {
    const res = await apiGenerateBranchUserPassword(token, userId);
    return { ok: true, email: res.email, password: res.password };
  });
}

// ---------------------------------------------------------------------------
// Training / LMS - courses & resources
// ---------------------------------------------------------------------------

export async function createCourseAction(data: CourseInput): Promise<{ ok: boolean; error?: string }> {
  return withSession('Create failed', ['/training/courses'], async (token) => {
    await apiCreateCourse(token, data);
    return { ok: true };
  });
}

export async function saveCertificateAction(
  data: { templateImage?: string | null; layout?: CertLayout; brandLogo?: string | null; brandAddress?: string | null },
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Save failed', ['/training/certificate'], async (token) => {
    await apiSaveCertificateConfig(token, data);
    return { ok: true };
  });
}

export async function saveCourseCertAction(
  courseId: string,
  data: { templateImage?: string | null; layout?: CertLayout },
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Save failed', [`/training/certificate/course/${courseId}`], async (token) => {
    await apiSaveCourseCertConfig(token, courseId, data);
    return { ok: true };
  });
}

export async function resetCourseCertAction(courseId: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Reset failed', [`/training/certificate/course/${courseId}`], async (token) => {
    await apiResetCourseCertConfig(token, courseId);
    return { ok: true };
  });
}

export async function createExceptionAction(data: ExceptionInput): Promise<{ ok: boolean; error?: string }> {
  return withSession('Request failed', ['/training/exceptions'], async (token) => {
    await apiCreateException(token, data);
    return { ok: true };
  });
}

export async function decideExceptionAction(id: string, status: 'APPROVED' | 'REJECTED', note?: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Decision failed', ['/training/exceptions', '/training/compliance'], async (token) => {
    await apiDecideException(token, id, status, note);
    return { ok: true };
  });
}

export async function createAssignmentAction(data: AssignmentInput): Promise<{ ok: boolean; error?: string }> {
  return withSession('Assign failed', ['/training/assignments'], async (token) => {
    await apiCreateAssignment(token, data);
    return { ok: true };
  });
}

export async function updateAssignmentAction(
  id: string,
  data: Partial<{ reason: string; note: string; dueAt: string | null; active: boolean }>,
): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/training/assignments'], async (token) => {
    await apiUpdateAssignment(token, id, data);
    return { ok: true };
  });
}

export async function updateCourseAction(id: string, data: Partial<CourseInput>): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/training/courses'], async (token) => {
    await apiUpdateCourse(token, id, data);
    return { ok: true };
  });
}

export async function deleteCourseAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', ['/training/courses'], async (token) => {
    await apiDeleteCourse(token, id);
    return { ok: true };
  });
}

export async function createResourceAction(data: ResourceInput): Promise<{ ok: boolean; error?: string }> {
  return withSession('Create failed', ['/training/resources'], async (token) => {
    await apiCreateResource(token, data);
    return { ok: true };
  });
}

export async function updateResourceAction(id: string, data: Partial<ResourceInput>): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/training/resources'], async (token) => {
    await apiUpdateResource(token, id, data);
    return { ok: true };
  });
}

export async function deleteResourceAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', ['/training/resources'], async (token) => {
    await apiDeleteResource(token, id);
    return { ok: true };
  });
}

// ── Curriculum (sections & lessons) ─────────────────────────────────────────

export async function getCourseCurriculumAction(courseId: string): Promise<{ course?: CourseWithCurriculum; error?: string }> {
  const session = await getSession();
  if (!session) return { error: 'Not authenticated' };
  try {
    const course = await apiGetCourse(session.accessToken, courseId);
    return { course };
  } catch (err) {
    return { error: errMsg(err, 'Load failed') };
  }
}

export async function createSectionAction(courseId: string, data: SectionInput): Promise<{ ok: boolean; error?: string }> {
  return withSession('Create failed', ['/training/courses'], async (token) => {
    await apiCreateSection(token, courseId, data);
    return { ok: true };
  });
}

export async function updateSectionAction(id: string, data: Partial<SectionInput>): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', [], async (token) => {
    await apiUpdateSection(token, id, data);
    return { ok: true };
  });
}

export async function deleteSectionAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', [], async (token) => {
    await apiDeleteSection(token, id);
    return { ok: true };
  });
}

export async function createLessonAction(sectionId: string, data: LessonInput): Promise<{ ok: boolean; error?: string }> {
  return withSession('Create failed', [], async (token) => {
    await apiCreateLesson(token, sectionId, data);
    return { ok: true };
  });
}

export async function updateLessonAction(id: string, data: Partial<LessonInput>): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', [], async (token) => {
    await apiUpdateLesson(token, id, data);
    return { ok: true };
  });
}

export async function deleteLessonAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', [], async (token) => {
    await apiDeleteLesson(token, id);
    return { ok: true };
  });
}

export async function loadCompletionsAction(
  filter: { state?: string; branchCode?: string; courseId?: string; passedOnly?: boolean },
): Promise<{ rows?: Completion[]; error?: string }> {
  const session = await getSession();
  if (!session) return { error: 'Not authenticated' };
  try {
    const rows = await apiTrainingCompletions(session.accessToken, filter);
    return { rows };
  } catch (err) {
    return { error: errMsg(err, 'Load failed') };
  }
}

// ---------------------------------------------------------------------------
// Global search (admin header)
// ---------------------------------------------------------------------------

export async function adminSearchAction(q: string): Promise<{ results?: SearchResult[]; error?: string }> {
  const session = await getSession();
  if (!session) return { error: 'Not authenticated' };
  try {
    const { results } = await apiAdminSearch(session.accessToken, q);
    return { results };
  } catch (err) {
    return { error: errMsg(err, 'Search failed') };
  }
}

// ---------------------------------------------------------------------------
// Regional offices
// ---------------------------------------------------------------------------

export async function createRegionalOfficeAction(data: RegionalOfficeInput): Promise<{ ok: boolean; error?: string }> {
  return withSession('Create failed', ['/branches'], async (token) => {
    await apiCreateRegionalOffice(token, data);
    return { ok: true };
  });
}

export async function updateRegionalOfficeAction(id: string, data: RegionalOfficeInput): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/branches'], async (token) => {
    await apiUpdateRegionalOffice(token, id, data);
    return { ok: true };
  });
}

export async function deleteRegionalOfficeAction(id: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Delete failed', ['/branches'], async (token) => {
    await apiDeleteRegionalOffice(token, id);
    return { ok: true };
  });
}

// ---------------------------------------------------------------------------
// Invite admin user + Google sign-in
// ---------------------------------------------------------------------------

export async function inviteUserAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  return withSession('Invite failed', ['/users'], async (token) => {
    await apiInviteUser(token, {
      email: formData.get('email') as string,
      name: formData.get('name') as string,
      role: (formData.get('role') as string) || undefined,
      regionalOfficeId: (formData.get('regionalOfficeId') as string) || undefined,
      accessExpiresAt: (formData.get('accessExpiresAt') as string) || undefined,
    });
    return { ok: true };
  });
}

export async function googleLoginAction(credential: string): Promise<StepUpResult> {
  if (!credential) return { error: 'Missing Google credential.' };
  try {
    return await beginStepUp(await apiGoogleLogin(credential));
  } catch (err) {
    return { error: errMsg(err, 'Google sign-in failed.') };
  }
}

// ---------------------------------------------------------------------------
// Agent → office requests (queue actions)
// ---------------------------------------------------------------------------

export async function loadOfficeRequestAction(id: string): Promise<{ request?: OfficeRequest; error?: string }> {
  const session = await getSession();
  if (!session) return { error: 'Not authenticated' };
  try {
    const request = await apiGetOfficeRequest(session.accessToken, id);
    return { request };
  } catch (err) {
    return { error: errMsg(err, 'Load failed') };
  }
}

export async function updateOfficeRequestAction(id: string, data: { status?: string; assignee?: string }): Promise<{ ok: boolean; error?: string }> {
  return withSession('Update failed', ['/requests'], async (token) => {
    await apiUpdateOfficeRequest(token, id, data);
    return { ok: true };
  });
}

export async function officeRequestMessageAction(id: string, body: string): Promise<{ ok: boolean; error?: string }> {
  return withSession('Send failed', [], async (token) => {
    await apiOfficeRequestMessage(token, id, body);
    return { ok: true };
  });
}

// ---------------------------------------------------------------------------
// Risk assessments
// ---------------------------------------------------------------------------

export async function loadRiskAssessmentsAction(ddFileId: string): Promise<{ rows?: RiskAssessment[]; error?: string }> {
  const session = await getSession();
  if (!session) return { error: 'Not authenticated' };
  try {
    const rows = await apiListRiskAssessments(session.accessToken, ddFileId);
    return { rows };
  } catch (err) {
    return { error: errMsg(err, 'Load failed') };
  }
}

export async function createRiskAssessmentAction(ddFileId: string, factors: RiskFactor[], notes?: string): Promise<{ ok: boolean; rating?: string; error?: string }> {
  return withSession('Save failed', [`/agent-dd/${ddFileId}`], async (token) => {
    const r = await apiCreateRiskAssessment(token, ddFileId, { factors, notes });
    return { ok: true, rating: r.rating };
  });
}
