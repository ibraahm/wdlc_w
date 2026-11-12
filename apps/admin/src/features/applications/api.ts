import { backend, query } from '@/lib/backend';
import type { AgentApplication, ApplicantFields, ApplicationAddress, TellerApplication } from './types';

const BASE = '/admin/agent-applications';

export const apiListApplications = (archived = false) =>
  backend.get<AgentApplication[]>(`${BASE}${query({ archived })}`);

export const apiSetApplicationStatus = (id: string, status: string) =>
  backend.patch<AgentApplication>(`${BASE}/${id}/status`, { status });

export const apiUpdateApplicant = (id: string, fields: ApplicantFields) =>
  backend.patch<AgentApplication>(`${BASE}/${id}/applicant`, fields);

export type ApplicationDetails = Partial<Record<'anticipatedDollarVolume' | 'totalLocations' | 'comments', string>>;

export const apiUpdateApplicationDetails = (id: string, details: ApplicationDetails) =>
  backend.patch<AgentApplication>(`${BASE}/${id}/details`, details);

export const apiUpdateApplicationAddress = (id: string, address: ApplicationAddress) =>
  backend.patch<AgentApplication>(`${BASE}/${id}/address`, address);

export const apiArchiveApplication = (id: string) => backend.patch<void>(`${BASE}/${id}/archive`);
export const apiUnarchiveApplication = (id: string) => backend.patch<void>(`${BASE}/${id}/unarchive`);
export const apiDeleteApplication = (id: string) => backend.del(`${BASE}/${id}`);
export const apiForceDeleteApplication = (id: string) => backend.del(`${BASE}/${id}/force`);

export const apiListTellerApplications = () => backend.get<TellerApplication[]>('/admin/teller-applications');

export type TellerApplicationUpdate = { branchCode?: string; status?: string };

export const apiUpdateTellerApplication = (id: string, data: TellerApplicationUpdate) =>
  backend.patch<TellerApplication>(`/admin/teller-applications/${id}`, data);
