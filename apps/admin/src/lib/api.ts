import { API, authFetch, handleResponse } from './api-client';
import type { HumanVerification } from './api-client';
export type { HumanVerification };

// Domain-split modules - re-exported so existing `@/lib/api` imports keep working.
export * from './api-training';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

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


export type Setting = {
  key: string;
  value: string;
};


// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export type LoginOutcome = AuthResult | { mfaRequired: true };

export async function apiLogin(
  email: string,
  password: string,
  opts?: HumanVerification & { code?: string },
): Promise<LoginOutcome> {
  const res = await fetch(`${API}/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, ...opts }),
  });
  return handleResponse<LoginOutcome>(res);
}

export type MfaSetup = { secret: string; otpauthUrl: string };

export async function apiGetMfaStatus(accessToken: string): Promise<{ enabled: boolean }> {
  const res = await authFetch('/admin/auth/2fa/status', accessToken);
  return handleResponse<{ enabled: boolean }>(res);
}

export async function apiSetupMfa(accessToken: string): Promise<MfaSetup> {
  const res = await authFetch('/admin/auth/2fa/setup', accessToken, { method: 'POST' });
  return handleResponse<MfaSetup>(res);
}

export async function apiEnableMfa(accessToken: string, code: string): Promise<{ ok: boolean }> {
  const res = await authFetch('/admin/auth/2fa/enable', accessToken, { method: 'POST', body: JSON.stringify({ code }) });
  return handleResponse<{ ok: boolean }>(res);
}

export async function apiDisableMfa(accessToken: string, code: string): Promise<{ ok: boolean }> {
  const res = await authFetch('/admin/auth/2fa/disable', accessToken, { method: 'POST', body: JSON.stringify({ code }) });
  return handleResponse<{ ok: boolean }>(res);
}

export async function apiRefresh(refreshToken: string): Promise<AuthResult> {
  const res = await fetch(`${API}/admin/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  return handleResponse<AuthResult>(res);
}

export async function apiLogout(accessToken: string, refreshToken: string): Promise<void> {
  const res = await authFetch('/admin/auth/logout', accessToken, {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
  await handleResponse<void>(res);
}

export async function apiForgotPassword(email: string, verification?: HumanVerification): Promise<{ ok: boolean }> {
  const res = await fetch(`${API}/admin/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, ...verification }),
  });
  return handleResponse<{ ok: boolean }>(res);
}

export async function apiResetPassword(
  token: string,
  newPassword: string,
): Promise<{ ok: boolean }> {
  const res = await fetch(`${API}/admin/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, newPassword }),
  });
  return handleResponse<{ ok: boolean }>(res);
}

export async function apiChangePassword(
  accessToken: string,
  currentPassword: string,
  newPassword: string,
): Promise<{ ok: boolean }> {
  const res = await authFetch('/admin/auth/change-password', accessToken, {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  return handleResponse<{ ok: boolean }>(res);
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export async function apiListUsers(accessToken: string): Promise<AdminUser[]> {
  const res = await authFetch('/admin/auth/users', accessToken);
  return handleResponse<AdminUser[]>(res);
}

export async function apiCreateUser(
  accessToken: string,
  data: { email: string; name: string; password: string; role?: string; regionalOfficeId?: string },
): Promise<AdminUser> {
  const res = await authFetch('/admin/auth/users', accessToken, {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return handleResponse<AdminUser>(res);
}

export async function apiSetUserRegion(
  accessToken: string,
  id: string,
  regionalOfficeId: string | null,
): Promise<{ id: string; regionalOfficeId: string | null }> {
  const res = await authFetch(`/admin/auth/users/${id}/region`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify({ regionalOfficeId }),
  });
  return handleResponse(res);
}

export async function apiSetUserActive(
  accessToken: string,
  id: string,
  active: boolean,
): Promise<{ id: string; active: boolean }> {
  const res = await authFetch(`/admin/auth/users/${id}/active`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify({ active }),
  });
  return handleResponse<{ id: string; active: boolean }>(res);
}

// ---------------------------------------------------------------------------
// Agents
// ---------------------------------------------------------------------------

export type AdminAgent = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  active: boolean;
  emailVerified: boolean;
  businessName: string | null;
  city: string | null;
  state: string | null;
  showOnMap: boolean;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
};

export async function apiListAgents(accessToken: string): Promise<AdminAgent[]> {
  const res = await authFetch('/admin/agents', accessToken);
  return handleResponse<AdminAgent[]>(res);
}

export async function apiSetAgentStatus(
  accessToken: string,
  id: string,
  status: string,
): Promise<{ id: string; status: string; showOnMap: boolean }> {
  const res = await authFetch(`/admin/agents/${id}/status`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return handleResponse(res);
}

export async function apiSetAgentVisibility(
  accessToken: string,
  id: string,
  showOnMap: boolean,
): Promise<{ id: string; status: string; showOnMap: boolean }> {
  const res = await authFetch(`/admin/agents/${id}/visibility`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify({ showOnMap }),
  });
  return handleResponse(res);
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export async function apiGetSettings(accessToken: string): Promise<Setting[]> {
  const res = await authFetch('/cms/settings', accessToken);
  return handleResponse<Setting[]>(res);
}

export async function apiSetSetting(
  accessToken: string,
  key: string,
  value: unknown,
): Promise<void> {
  const res = await authFetch(`/cms/settings/${key}`, accessToken, {
    method: 'PUT',
    body: JSON.stringify({ value }),
  });
  await handleResponse<void>(res);
}

export async function apiDeleteSetting(accessToken: string, key: string): Promise<void> {
  const res = await authFetch(`/cms/settings/${key}`, accessToken, { method: 'DELETE' });
  await handleResponse<void>(res);
}

// ---------------------------------------------------------------------------
// Audit
// ---------------------------------------------------------------------------

export type AuditLogEntry = {
  id: string;
  action: string;
  actorType?: string | null;
  entity?: string | null;
  entityId?: string | null;
  ip?: string | null;
  before?: unknown;
  after?: unknown;
  createdAt: string;
  admin?: { email: string; name: string } | null;
  agent?: { email: string; firstName: string; lastName: string } | null;
};

export type AuditLogQuery = {
  entity?: string;
  action?: string;
  actorType?: string;
  from?: string;
  to?: string;
  take?: number;
  skip?: number;
};

export async function apiGetAuditLog(
  accessToken: string,
  params?: AuditLogQuery,
): Promise<{ items: AuditLogEntry[]; total: number }> {
  const qs = new URLSearchParams();
  (['entity', 'action', 'actorType', 'from', 'to'] as const).forEach((k) => {
    if (params?.[k]) qs.set(k, String(params[k]));
  });
  if (params?.take != null) qs.set('take', String(params.take));
  if (params?.skip != null) qs.set('skip', String(params.skip));
  const res = await authFetch(`/admin/audit${qs.size ? '?' + qs : ''}`, accessToken);
  return handleResponse<{ items: AuditLogEntry[]; total: number }>(res);
}

// ---------------------------------------------------------------------------
// Agent Locations (imported)
// ---------------------------------------------------------------------------

export type AdminLocation = {
  id: string;
  businessName: string;
  addressLine: string | null;
  city: string;
  state: string;
  zip: string | null;
  country: string;
  publicPhone: string | null;
  latitude: number | null;
  longitude: number | null;
  active: boolean;
  importKey: string | null;
  createdAt: string;
};

export async function apiListLocations(accessToken: string): Promise<AdminLocation[]> {
  const res = await authFetch('/admin/locations', accessToken);
  return handleResponse<AdminLocation[]>(res);
}

export async function apiImportLocations(
  accessToken: string,
  file: File,
): Promise<{ created: number; updated: number; geocoded: number }> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch(`${API}/admin/locations/import`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: fd,
  });
  return handleResponse<{ created: number; updated: number; geocoded: number }>(res);
}

export type LocationInput = {
  businessName: string;
  addressLine?: string;
  city: string;
  state: string;
  zip?: string;
  country?: string;
  publicPhone?: string;
  active?: boolean;
};

export async function apiCreateLocation(
  accessToken: string,
  data: LocationInput,
): Promise<AdminLocation> {
  const res = await authFetch('/admin/locations', accessToken, {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return handleResponse<AdminLocation>(res);
}

export async function apiUpdateLocation(
  accessToken: string,
  id: string,
  data: Partial<LocationInput>,
): Promise<AdminLocation> {
  const res = await authFetch(`/admin/locations/${id}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  return handleResponse<AdminLocation>(res);
}

export async function apiToggleLocationActive(
  accessToken: string,
  id: string,
  active: boolean,
): Promise<AdminLocation> {
  const res = await authFetch(`/admin/locations/${id}/active`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify({ active }),
  });
  return handleResponse<AdminLocation>(res);
}

export async function apiDeleteLocation(accessToken: string, id: string): Promise<void> {
  const res = await authFetch(`/admin/locations/${id}`, accessToken, { method: 'DELETE' });
  await handleResponse<void>(res);
}

// ---------------------------------------------------------------------------
// Agent Applications (Become an Agent leads)
// ---------------------------------------------------------------------------

export type AgentApplication = {
  id: string;
  applicantType?: string;
  firstName: string;
  lastName: string;
  company: string | null;
  businessStreet: string;
  businessCountry: string;
  businessState: string | null;
  businessCity: string;
  businessZip: string;
  businessPhone: string;
  email: string;
  howFound: string | null;
  howFoundOther: string | null;
  businessType: string | null;
  businessTypeOther: string | null;
  productsOffered: string | null;
  currentlyProvides: boolean;
  currentProvider: string | null;
  currentProviderOther: string | null;
  providedPast: boolean;
  pastProvider: string | null;
  pastProviderOther: string | null;
  declinedBefore: boolean;
  declinedExplain: string | null;
  preferredLanguage: string | null;
  preferredLanguageOther: string | null;
  monthlyVolume: string | null;
  anticipatedDollarVolume: string | null;
  totalLocations: string | null;
  comments: string | null;
  signatureName: string | null;
  signatureTitle: string | null;
  signatureConsent: boolean;
  signatureConsentText: string | null;
  signatureClientTimestamp: string | null;
  signatureAcceptedAt: string | null;
  signatureIp: string | null;
  signatureUserAgent: string | null;
  status: string;
  createdAt: string;
  archivedAt?: string | null;
  ddFile?: {
    id: string;
    stage: string;
    riskRating: 'LOW' | 'MEDIUM' | 'HIGH' | null;
    updatedAt: string;
    archivedAt?: string | null;
  } | null;
};

export type ApplicationAddress = {
  businessStreet: string;
  businessCountry: string;
  businessState: string;
  businessCity: string;
  businessZip: string;
  businessPhone: string;
};

export async function apiListApplications(
  accessToken: string,
  archived = false,
): Promise<AgentApplication[]> {
  const res = await authFetch(
    `/admin/agent-applications${archived ? '?archived=true' : ''}`,
    accessToken,
  );
  return handleResponse<AgentApplication[]>(res);
}

export async function apiArchiveApplication(accessToken: string, id: string): Promise<void> {
  const res = await authFetch(`/admin/agent-applications/${id}/archive`, accessToken, { method: 'PATCH' });
  await handleResponse<void>(res);
}

export async function apiUnarchiveApplication(accessToken: string, id: string): Promise<void> {
  const res = await authFetch(`/admin/agent-applications/${id}/unarchive`, accessToken, { method: 'PATCH' });
  await handleResponse<void>(res);
}

export async function apiForceDeleteApplication(accessToken: string, id: string): Promise<void> {
  const res = await authFetch(`/admin/agent-applications/${id}/force`, accessToken, { method: 'DELETE' });
  await handleResponse<void>(res);
}

export type ApplicantFields = {
  firstName?: string; lastName?: string; company?: string;
  email?: string; businessType?: string; businessTypeOther?: string;
};

export async function apiUpdateApplicant(
  accessToken: string,
  id: string,
  fields: ApplicantFields,
): Promise<AgentApplication> {
  const res = await authFetch(`/admin/agent-applications/${id}/applicant`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(fields),
  });
  return handleResponse<AgentApplication>(res);
}

export async function apiUpdateApplicationDetails(
  accessToken: string,
  id: string,
  details: { anticipatedDollarVolume?: string; totalLocations?: string; comments?: string },
): Promise<AgentApplication> {
  const res = await authFetch(`/admin/agent-applications/${id}/details`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(details),
  });
  return handleResponse<AgentApplication>(res);
}

export async function apiUpdateApplicationAddress(
  accessToken: string,
  id: string,
  address: ApplicationAddress,
): Promise<AgentApplication> {
  const res = await authFetch(`/admin/agent-applications/${id}/address`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(address),
  });
  return handleResponse<AgentApplication>(res);
}

// ---------------------------------------------------------------------------
// System status (SUPER_ADMIN) - read-only config/health, no secret values
// ---------------------------------------------------------------------------

export type SystemStatusItem = {
  label: string;
  state: 'ok' | 'warn' | 'off' | 'info';
  value: string;
  hint?: string;
};
export type SystemStatusGroup = { title: string; items: SystemStatusItem[] };
export type SystemStatus = {
  generatedAt: string;
  environment: string;
  groups: SystemStatusGroup[];
};

export async function apiGetSystemStatus(accessToken: string): Promise<SystemStatus> {
  const res = await authFetch('/admin/system/status', accessToken);
  return handleResponse<SystemStatus>(res);
}

// Multipart send - do NOT set Content-Type; the runtime adds the boundary.
export async function apiSendApplicationDocuSign(
  accessToken: string,
  id: string,
  form: FormData,
): Promise<{ envelopeId: string }> {
  const res = await fetch(`${API}/admin/agent-applications/${id}/docusign`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: form,
  });
  return handleResponse<{ envelopeId: string }>(res);
}

export async function apiSetApplicationStatus(
  accessToken: string,
  id: string,
  status: string,
): Promise<AgentApplication> {
  const res = await authFetch(`/admin/agent-applications/${id}/status`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return handleResponse<AgentApplication>(res);
}

export async function apiDeleteApplication(accessToken: string, id: string): Promise<void> {
  const res = await authFetch(`/admin/agent-applications/${id}`, accessToken, { method: 'DELETE' });
  await handleResponse<void>(res);
}

// ---------------------------------------------------------------------------
// Website submissions (read-only inbox for public forms)
// ---------------------------------------------------------------------------

export type SubmissionMessage = {
  id: string;
  kind: 'REPLY' | 'NOTE';
  body: string;
  toEmail?: string | null;
  authorName?: string | null;
  emailError?: string | null;
  createdAt: string;
};

export type WebsiteSubmission = {
  id: string;
  status: string;
  assignee?: string | null;
  data: Record<string, unknown>;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  messages?: SubmissionMessage[];
};

export type SubmissionRow = { form: { id: string; name: string }; submission: WebsiteSubmission };

// All submissions across every form in one request (newest first, capped).
export async function apiListAllSubmissions(accessToken: string, archived = false): Promise<SubmissionRow[]> {
  const res = await authFetch(`/cms/forms/all-submissions${archived ? '?archived=true' : ''}`, accessToken);
  return handleResponse<SubmissionRow[]>(res);
}

export async function apiArchiveSubmission(accessToken: string, submissionId: string): Promise<void> {
  const res = await authFetch(`/cms/forms/submissions/${submissionId}/archive`, accessToken, { method: 'PATCH' });
  await handleResponse<void>(res);
}

export async function apiUnarchiveSubmission(accessToken: string, submissionId: string): Promise<void> {
  const res = await authFetch(`/cms/forms/submissions/${submissionId}/unarchive`, accessToken, { method: 'PATCH' });
  await handleResponse<void>(res);
}

export async function apiDeleteSubmission(accessToken: string, submissionId: string): Promise<void> {
  const res = await authFetch(`/cms/forms/submissions/${submissionId}`, accessToken, { method: 'DELETE' });
  await handleResponse<void>(res);
}

// ---------------------------------------------------------------------------
// Partners
// ---------------------------------------------------------------------------

export type Partner = {
  id: string;
  name: string;
  type: string;
  description?: string;
  website?: string;
  logoUrl?: string;
  region?: string;
  featured: boolean;
  active: boolean;
  order: number;
  createdAt?: string;
  updatedAt?: string;
};

export async function apiListPartners(accessToken: string): Promise<Partner[]> {
  const res = await authFetch('/cms/partners/admin', accessToken);
  return handleResponse<Partner[]>(res);
}

export async function apiCreatePartner(accessToken: string, data: Partial<Partner>): Promise<Partner> {
  const res = await authFetch('/cms/partners', accessToken, { method: 'POST', body: JSON.stringify(data) });
  return handleResponse<Partner>(res);
}

export async function apiUpdatePartner(accessToken: string, id: string, data: Partial<Partner>): Promise<Partner> {
  const res = await authFetch(`/cms/partners/${id}`, accessToken, { method: 'PATCH', body: JSON.stringify(data) });
  return handleResponse<Partner>(res);
}

export async function apiDeletePartner(accessToken: string, id: string): Promise<void> {
  const res = await authFetch(`/cms/partners/${id}`, accessToken, { method: 'DELETE' });
  await handleResponse<void>(res);
}

// ---------------------------------------------------------------------------
// Network countries (payout map)
// ---------------------------------------------------------------------------

export type PayoutDetails = {
  mobileMoney?: string[];
  cashPartner?: string;
  bankName?: string;
};

export type NetworkCountry = {
  id: string;
  name: string;
  payoutTypes: string[];
  payoutDetails?: PayoutDetails;
  flagUrl?: string;
  active: boolean;
  updatedAt?: string;
};

export async function apiListNetworkCountries(accessToken: string): Promise<NetworkCountry[]> {
  const res = await authFetch('/cms/network/admin', accessToken);
  return handleResponse<NetworkCountry[]>(res);
}

export async function apiCreateNetworkCountry(accessToken: string, data: Partial<NetworkCountry>): Promise<NetworkCountry> {
  const res = await authFetch('/cms/network', accessToken, { method: 'POST', body: JSON.stringify(data) });
  return handleResponse<NetworkCountry>(res);
}

export async function apiUpdateNetworkCountry(accessToken: string, id: string, data: Partial<NetworkCountry>): Promise<NetworkCountry> {
  const res = await authFetch(`/cms/network/${id}`, accessToken, { method: 'PATCH', body: JSON.stringify(data) });
  return handleResponse<NetworkCountry>(res);
}

export async function apiDeleteNetworkCountry(accessToken: string, id: string): Promise<void> {
  const res = await authFetch(`/cms/network/${id}`, accessToken, { method: 'DELETE' });
  await handleResponse<void>(res);
}

// ─── Agent Due Diligence (lifecycle) ────────────────────────────────────────
export interface DDDocument {
  id: string;
  code: string;
  section: 'DOCUMENTATION' | 'COMPLIANCE' | 'ONGOING';
  label: string;
  present: boolean;
  // The stored date. Its meaning depends on dateBasis: an expiry, a received
  // date, or unused (NONE). Kept as `expiry` for backward compatibility.
  expiry: string | null;
  dateBasis?: 'EXPIRY' | 'RECEIVED' | 'NONE';
  recheckMonths?: number | null;
  dueDate?: string | null; // computed: expiry, or received + recheck cadence
  status: 'OK' | 'EXPIRING' | 'EXPIRED' | 'MISSING' | 'NA';
  // Operating-critical document (license, ID, agreement, sanctions/AML/BSA):
  // a lapse is escalated above administrative items.
  critical?: boolean;
  notes: string | null;
  dropboxUrl: string | null;
}

export interface DDFile {
  id: string;
  applicationId: string | null;
  application?: {
    id: string;
    applicantType: string;
    firstName: string;
    lastName: string;
    company: string | null;
    businessStreet: string;
    businessCountry: string;
    businessState: string | null;
    businessCity: string;
    businessZip: string;
    businessPhone: string;
    email: string;
    howFound: string | null;
    howFoundOther: string | null;
    businessType: string | null;
    businessTypeOther: string | null;
    productsOffered: string | null;
    currentlyProvides: boolean;
    currentProvider: string | null;
    currentProviderOther: string | null;
    providedPast: boolean;
    pastProvider: string | null;
    pastProviderOther: string | null;
    declinedBefore: boolean;
    declinedExplain: string | null;
    preferredLanguage: string | null;
    preferredLanguageOther: string | null;
    monthlyVolume: string | null;
    anticipatedDollarVolume: string | null;
    totalLocations: string | null;
    comments: string | null;
    signatureName: string | null;
    signatureTitle: string | null;
    signatureConsent: boolean;
    signatureConsentText: string | null;
    signatureClientTimestamp: string | null;
    signatureAcceptedAt: string | null;
    signatureIp: string | null;
    signatureUserAgent: string | null;
    status: string;
    createdAt: string;
    updatedAt: string;
  } | null;
  agentName: string;
  branchCode?: string | null;
  entityType: 'BUSINESS' | 'INDIVIDUAL';
  states: string | null;
  regionalOffice: string | null;
  stage: string;
  riskRating: 'LOW' | 'MEDIUM' | 'HIGH' | null;
  onboardedAt: string | null;
  lastReviewedAt: string | null;
  reviewedBy: string | null;
  nextReviewDueAt: string | null;
  createdAt: string;
  updatedAt: string;
  documents?: DDDocument[];
  criticalIssues?: { code: string; label: string; status: 'OK' | 'EXPIRING' | 'EXPIRED' | 'MISSING' | 'NA' }[];
  signatures?: DDSignatureDoc[];
  lifecycle?: { allowedStages: string[]; blockers: string[]; readyForActivation: boolean };
  summary?: Record<string, number>;
  compliant?: boolean;
}

export type DDSignatureDoc = {
  id: string;
  label: string;
  status: 'PENDING' | 'SENT' | 'SIGNED' | 'DECLINED';
  method: string | null;
  sentAt: string | null;
  signedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function apiAddDDSignature(
  accessToken: string,
  ddFileId: string,
  data: { label: string; method?: string },
): Promise<DDSignatureDoc> {
  const res = await authFetch(`/admin/agent-dd/${ddFileId}/signatures`, accessToken, {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return handleResponse<DDSignatureDoc>(res);
}

export async function apiUpdateDDSignature(
  accessToken: string,
  sigId: string,
  data: Partial<{ label: string; status: string; method: string | null; sentAt: string | null; signedAt: string | null; notes: string | null }>,
): Promise<DDSignatureDoc> {
  const res = await authFetch(`/admin/agent-dd/signatures/${sigId}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  return handleResponse<DDSignatureDoc>(res);
}

export async function apiDeleteDDSignature(accessToken: string, sigId: string): Promise<void> {
  const res = await authFetch(`/admin/agent-dd/signatures/${sigId}`, accessToken, { method: 'DELETE' });
  await handleResponse<void>(res);
}

export async function apiGetDocuSignConfig(
  accessToken: string,
): Promise<{ enabled: boolean; configured: boolean; available: boolean }> {
  const res = await authFetch('/admin/agent-applications/docusign/config', accessToken);
  return handleResponse(res);
}

export interface DDDashboard {
  expiring: number;
  expired: number;
  missing: number;
  reviewsDue: number;
}

export async function apiListDDFiles(accessToken: string, stage?: string): Promise<DDFile[]> {
  const q = stage ? `?stage=${encodeURIComponent(stage)}` : '';
  const res = await authFetch(`/admin/agent-dd${q}`, accessToken);
  return handleResponse<DDFile[]>(res);
}

export async function apiDDDashboard(accessToken: string): Promise<DDDashboard> {
  const res = await authFetch('/admin/agent-dd/dashboard', accessToken);
  return handleResponse<DDDashboard>(res);
}

export async function apiGetDDFile(accessToken: string, id: string): Promise<DDFile> {
  const res = await authFetch(`/admin/agent-dd/${id}`, accessToken);
  return handleResponse<DDFile>(res);
}

export interface CreateDDFileInput {
  agentName: string;
  entityType?: string;
  states?: string;
  regionalOffice?: string;
  applicationId?: string;
}

export async function apiCreateDDFile(accessToken: string, data: CreateDDFileInput): Promise<DDFile> {
  const res = await authFetch('/admin/agent-dd', accessToken, { method: 'POST', body: JSON.stringify(data) });
  return handleResponse<DDFile>(res);
}

export async function apiUpdateDDDocument(
  accessToken: string,
  fileId: string,
  code: string,
  data: Partial<Pick<DDDocument, 'present' | 'expiry' | 'notes' | 'dropboxUrl'>>,
): Promise<DDDocument> {
  const res = await authFetch(`/admin/agent-dd/${fileId}/documents/${code}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  return handleResponse<DDDocument>(res);
}

export async function apiSetDDStage(accessToken: string, id: string, stage: string): Promise<DDFile> {
  const res = await authFetch(`/admin/agent-dd/${id}/stage`, accessToken, { method: 'PATCH', body: JSON.stringify({ stage }) });
  return handleResponse<DDFile>(res);
}

export async function apiSetDDRisk(accessToken: string, id: string, riskRating: string): Promise<DDFile> {
  const res = await authFetch(`/admin/agent-dd/${id}/risk`, accessToken, { method: 'PATCH', body: JSON.stringify({ riskRating }) });
  return handleResponse<DDFile>(res);
}

export async function apiRecordDDReview(
  accessToken: string,
  id: string,
  nextReviewDueAt?: string,
): Promise<DDFile> {
  // Reviewer + date are stamped server-side from the signed-in admin.
  const res = await authFetch(`/admin/agent-dd/${id}/review`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify({ nextReviewDueAt }),
  });
  return handleResponse<DDFile>(res);
}

// ---------------------------------------------------------------------------
// News Posts
// ---------------------------------------------------------------------------

export type NewsPost = {
  id: string;
  title: string;
  slug: string;
  category: string; // NEWS | PRESS
  summary?: string;
  body: string;
  author?: string;
  imageUrl?: string;
  publishedAt?: string;
  status: string; // DRAFT | PUBLISHED
  createdAt: string;
  updatedAt: string;
};

export type NewsPostInput = {
  title: string;
  slug: string;
  category?: string;
  summary?: string;
  body?: string;
  author?: string;
  imageUrl?: string;
  status?: string;
  publishedAt?: string | null;
};

export async function apiListNewsPosts(accessToken: string, category?: string): Promise<NewsPost[]> {
  const qs = category ? `?category=${category}` : '';
  const res = await authFetch(`/cms/news/admin/all${qs}`, accessToken);
  return handleResponse<NewsPost[]>(res);
}

export async function apiCreateNewsPost(accessToken: string, data: NewsPostInput): Promise<NewsPost> {
  const res = await authFetch('/cms/news', accessToken, { method: 'POST', body: JSON.stringify(data) });
  return handleResponse<NewsPost>(res);
}

export async function apiUpdateNewsPost(accessToken: string, id: string, data: Partial<NewsPostInput>): Promise<NewsPost> {
  const res = await authFetch(`/cms/news/${id}`, accessToken, { method: 'PATCH', body: JSON.stringify(data) });
  return handleResponse<NewsPost>(res);
}

export async function apiDeleteNewsPost(accessToken: string, id: string): Promise<{ ok: boolean }> {
  const res = await authFetch(`/cms/news/${id}`, accessToken, { method: 'DELETE' });
  return handleResponse<{ ok: boolean }>(res);
}

// ---------------------------------------------------------------------------
// Navigation menus (header / utility bar / footer)
// ---------------------------------------------------------------------------

export type NavLocation = 'HEADER' | 'UTILITY' | 'FOOTER';

export interface NavItem {
  id: string;
  label: string;
  href: string;
  location: string;
  column: string | null;
  order: number;
  visible: boolean;
  parentId: string | null;
  children?: NavItem[];
}

export interface NavItemInput {
  label: string;
  href: string;
  location?: string;
  column?: string | null;
  order?: number;
  visible?: boolean;
  parentId?: string | null;
}

export async function apiListNav(accessToken: string, location?: string): Promise<NavItem[]> {
  const q = location ? `?location=${encodeURIComponent(location)}` : '';
  const res = await authFetch(`/cms/nav/admin${q}`, accessToken);
  return handleResponse<NavItem[]>(res);
}

export async function apiCreateNavItem(accessToken: string, data: NavItemInput): Promise<NavItem> {
  const res = await authFetch('/cms/nav', accessToken, { method: 'POST', body: JSON.stringify(data) });
  return handleResponse<NavItem>(res);
}

export async function apiUpdateNavItem(accessToken: string, id: string, data: Partial<NavItemInput>): Promise<NavItem> {
  const res = await authFetch(`/cms/nav/${id}`, accessToken, { method: 'PATCH', body: JSON.stringify(data) });
  return handleResponse<NavItem>(res);
}

export async function apiDeleteNavItem(accessToken: string, id: string): Promise<void> {
  const res = await authFetch(`/cms/nav/${id}`, accessToken, { method: 'DELETE' });
  await handleResponse<void>(res);
}

export async function apiReorderNav(accessToken: string, items: { id: string; order: number }[]): Promise<void> {
  const res = await authFetch('/cms/nav/reorder', accessToken, { method: 'PATCH', body: JSON.stringify({ items }) });
  await handleResponse<void>(res);
}

export async function apiSetDDBranchCode(accessToken: string, id: string, branchCode: string): Promise<DDFile> {
  const res = await authFetch(`/admin/agent-dd/${id}/branch-code`, accessToken, { method: 'PATCH', body: JSON.stringify({ branchCode }) });
  return handleResponse<DDFile>(res);
}

// ---------------------------------------------------------------------------
// Teller applications
// ---------------------------------------------------------------------------

export type TellerApplication = {
  id: string;
  branchCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  addressLine?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  signatureName?: string | null;
  status: string;
  createdAt: string;
};

export async function apiListTellerApplications(accessToken: string): Promise<TellerApplication[]> {
  const res = await authFetch('/admin/teller-applications', accessToken);
  return handleResponse<TellerApplication[]>(res);
}

export async function apiUpdateTellerApplication(
  accessToken: string,
  id: string,
  data: { branchCode?: string; status?: string },
): Promise<TellerApplication> {
  const res = await authFetch(`/admin/teller-applications/${id}`, accessToken, { method: 'PATCH', body: JSON.stringify(data) });
  return handleResponse<TellerApplication>(res);
}

export async function apiSetSubmissionStatus(accessToken: string, submissionId: string, status: string, assignee?: string): Promise<void> {
  const res = await authFetch(`/cms/forms/submissions/${submissionId}/status`, accessToken, { method: 'PATCH', body: JSON.stringify({ status, assignee }) });
  await handleResponse<void>(res);
}

export async function apiAddSubmissionNote(accessToken: string, submissionId: string, body: string): Promise<SubmissionMessage> {
  const res = await authFetch(`/cms/forms/submissions/${submissionId}/note`, accessToken, { method: 'POST', body: JSON.stringify({ body }) });
  return handleResponse<SubmissionMessage>(res);
}

export async function apiReplySubmission(accessToken: string, submissionId: string, subject: string, body: string): Promise<SubmissionMessage> {
  const res = await authFetch(`/cms/forms/submissions/${submissionId}/reply`, accessToken, { method: 'POST', body: JSON.stringify({ subject, body }) });
  return handleResponse<SubmissionMessage>(res);
}

// ---------------------------------------------------------------------------
// Active agent branches (register of live agents + their portal users)
// ---------------------------------------------------------------------------

export type BranchUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  role: string; // PRINCIPAL | TELLER
  status: string;
  active: boolean;
  lastLoginAt?: string | null;
};

export type AgentBranch = {
  id: string;
  branchCode: string;
  agentName: string;
  stage: string;
  riskRating: string | null;
  nextReviewDueAt: string | null;
  lastReviewedAt: string | null;
  reviewDue: boolean;
  compliant: boolean;
  summary: Record<string, number>;
  application?: { firstName: string; lastName: string; email: string; businessCity?: string | null; businessState?: string | null } | null;
  users: BranchUser[];
};

export async function apiListBranches(accessToken: string): Promise<AgentBranch[]> {
  const res = await authFetch('/admin/agent-dd/branches', accessToken);
  return handleResponse<AgentBranch[]>(res);
}

export async function apiResendBranchUserSetup(accessToken: string, userId: string): Promise<void> {
  const res = await authFetch(`/admin/agent-dd/users/${userId}/resend-setup`, accessToken, { method: 'POST' });
  await handleResponse<void>(res);
}

export async function apiVerifyBranchUser(accessToken: string, userId: string): Promise<void> {
  const res = await authFetch(`/admin/agent-dd/users/${userId}/verify`, accessToken, { method: 'POST' });
  await handleResponse<void>(res);
}

export async function apiGenerateBranchUserPassword(accessToken: string, userId: string): Promise<{ email: string; password: string }> {
  const res = await authFetch(`/admin/agent-dd/users/${userId}/generate-password`, accessToken, { method: 'POST' });
  return handleResponse<{ email: string; password: string }>(res);
}

// ---------------------------------------------------------------------------
// Dashboard cockpit + global search
// ---------------------------------------------------------------------------

export type DashboardSummary = {
  applications: { total: number; new: number; reviewing: number; approved: number; rejected: number; pending: number };
  pipeline: { application: number; underReview: number; ddInProgress: number; active: number; suspended: number; terminated: number };
  branches: { active: number; portalUsers: number; principals: number; tellers: number; unverifiedUsers: number };
  dd: { expired: number; expiring: number; missing: number; reviewsDue: number };
  tellerApplicationsPending: number;
  submissionsOpen: number;
  training: { coursesPublished: number; coursesPastDue: number; completionsTotal: number; completionsPassed: number };
};

export type SearchResult = {
  type: 'Application' | 'DD file' | 'Portal user' | 'Teller app';
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  href: string;
};

export async function apiDashboardSummary(accessToken: string): Promise<DashboardSummary> {
  const res = await authFetch('/admin/dashboard/summary', accessToken);
  return handleResponse<DashboardSummary>(res);
}

export async function apiAdminSearch(accessToken: string, q: string): Promise<{ query: string; results: SearchResult[] }> {
  const res = await authFetch(`/admin/search?q=${encodeURIComponent(q)}`, accessToken);
  return handleResponse<{ query: string; results: SearchResult[] }>(res);
}

// ---------------------------------------------------------------------------
// Agent 360 record view
// ---------------------------------------------------------------------------

export type AgentProfile = {
  ddFile: {
    id: string; agentName: string; branchCode: string | null; entityType: string;
    states: string | null; regionalOffice: string | null; stage: string; riskRating: string | null;
    onboardedAt: string | null; lastReviewedAt: string | null; reviewedBy: string | null; nextReviewDueAt: string | null;
    documents: { code: string; section: string; label: string; present: boolean; status: string; expiry: string | null; notes: string | null; dropboxUrl: string | null }[];
    documentSummary: Record<string, number>;
    compliant: boolean;
  };
  application: Record<string, any> | null;
  users: { id: string; firstName: string; lastName: string; email: string; phone: string | null; role: string; status: string; active: boolean; emailVerified: boolean; lastLoginAt: string | null; createdAt: string }[];
  training: { id: string; courseTitle: string; category: string; score: number; passed: boolean; passingScore: number; attempt: number; completedAt: string; agentId: string }[];
  timeline: { id: string; action: string; createdAt: string; actor: string | null }[];
};

export async function apiAgentProfile(accessToken: string, ddFileId: string): Promise<AgentProfile> {
  const res = await authFetch(`/admin/agent-profile/${ddFileId}`, accessToken);
  return handleResponse<AgentProfile>(res);
}

// ---------------------------------------------------------------------------
// Regional offices
// ---------------------------------------------------------------------------

export type RegionalOffice = {
  id: string;
  code: string;
  name: string;
  states: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  active: boolean;
  agentCount?: number;
  createdAt?: string;
};

export type RegionalOfficeInput = {
  code?: string;
  name?: string;
  states?: string;
  contactEmail?: string;
  contactPhone?: string;
  active?: boolean;
};

export async function apiListRegionalOffices(accessToken: string): Promise<RegionalOffice[]> {
  const res = await authFetch('/admin/regional-offices', accessToken);
  return handleResponse<RegionalOffice[]>(res);
}

export async function apiCreateRegionalOffice(accessToken: string, data: RegionalOfficeInput): Promise<RegionalOffice> {
  const res = await authFetch('/admin/regional-offices', accessToken, { method: 'POST', body: JSON.stringify(data) });
  return handleResponse<RegionalOffice>(res);
}

export async function apiUpdateRegionalOffice(accessToken: string, id: string, data: RegionalOfficeInput): Promise<RegionalOffice> {
  const res = await authFetch(`/admin/regional-offices/${id}`, accessToken, { method: 'PATCH', body: JSON.stringify(data) });
  return handleResponse<RegionalOffice>(res);
}

export async function apiDeleteRegionalOffice(accessToken: string, id: string): Promise<void> {
  const res = await authFetch(`/admin/regional-offices/${id}`, accessToken, { method: 'DELETE' });
  await handleResponse<void>(res);
}

// ---------------------------------------------------------------------------
// Invite + Google sign-in (admin)
// ---------------------------------------------------------------------------

export async function apiInviteUser(
  accessToken: string,
  data: { email: string; name: string; role?: string; regionalOfficeId?: string; accessExpiresAt?: string },
): Promise<AdminUser> {
  const res = await authFetch('/admin/auth/users/invite', accessToken, { method: 'POST', body: JSON.stringify(data) });
  return handleResponse<AdminUser>(res);
}

export async function apiGoogleLogin(credential: string): Promise<AuthResult> {
  const res = await fetch(`${API}/admin/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ credential }),
  });
  return handleResponse<AuthResult>(res);
}

// ---------------------------------------------------------------------------
// Agent → office requests (admin / regional officer queue)
// ---------------------------------------------------------------------------

export type RequestAttachment = { name: string; url: string; kind?: string };
export type RequestMessage = { id: string; authorType: string; authorName: string | null; body: string; createdAt: string };
export type OfficeRequest = {
  id: string; type: string; subject: string; details: string; status: string;
  attachments: RequestAttachment[]; assignee: string | null; branchCode: string | null;
  regionalOfficeId: string | null; createdAt: string; updatedAt: string;
  agent?: { firstName: string; lastName: string; email: string } | null;
  messages?: RequestMessage[];
};

export async function apiListOfficeRequests(accessToken: string, status?: string): Promise<OfficeRequest[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  const res = await authFetch(`/admin/requests${qs}`, accessToken);
  return handleResponse<OfficeRequest[]>(res);
}
export async function apiGetOfficeRequest(accessToken: string, id: string): Promise<OfficeRequest> {
  const res = await authFetch(`/admin/requests/${id}`, accessToken);
  return handleResponse<OfficeRequest>(res);
}
export async function apiUpdateOfficeRequest(accessToken: string, id: string, data: { status?: string; assignee?: string }): Promise<OfficeRequest> {
  const res = await authFetch(`/admin/requests/${id}`, accessToken, { method: 'PATCH', body: JSON.stringify(data) });
  return handleResponse<OfficeRequest>(res);
}
export async function apiOfficeRequestMessage(accessToken: string, id: string, body: string): Promise<RequestMessage> {
  const res = await authFetch(`/admin/requests/${id}/messages`, accessToken, { method: 'POST', body: JSON.stringify({ body }) });
  return handleResponse<RequestMessage>(res);
}

// ---------------------------------------------------------------------------
// Risk assessments (per DD file)
// ---------------------------------------------------------------------------

export type RiskFactor = { key: string; label: string; rating: number };
export type RiskAssessment = {
  id: string; ddFileId: string; factors: RiskFactor[]; score: number; rating: string;
  notes: string | null; assessedBy: string | null; createdAt: string;
};

export async function apiListRiskAssessments(accessToken: string, ddFileId: string): Promise<RiskAssessment[]> {
  const res = await authFetch(`/admin/agent-dd/${ddFileId}/risk-assessments`, accessToken);
  return handleResponse<RiskAssessment[]>(res);
}
export async function apiCreateRiskAssessment(accessToken: string, ddFileId: string, data: { factors: RiskFactor[]; notes?: string }): Promise<RiskAssessment> {
  const res = await authFetch(`/admin/agent-dd/${ddFileId}/risk-assessments`, accessToken, { method: 'POST', body: JSON.stringify(data) });
  return handleResponse<RiskAssessment>(res);
}

// ---------------------------------------------------------------------------
// Visitor analytics (web / portal / admin traffic)
// ---------------------------------------------------------------------------

export type AnalyticsSummary = {
  rangeDays: number;
  totalVisits: number;
  uniqueVisitors: number;
  byPortal: { portal: string; visits: number }[];
  topCountries: { country: string; visits: number }[];
  topPaths: { portal: string; path: string; visits: number }[];
  daily: { date: string; visits: number }[];
};

export async function apiGetAnalyticsSummary(accessToken: string, days = 30): Promise<AnalyticsSummary> {
  const res = await authFetch(`/admin/analytics/summary?days=${days}`, accessToken);
  return handleResponse<AnalyticsSummary>(res);
}

