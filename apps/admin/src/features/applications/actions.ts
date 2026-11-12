'use server';

import { runAction, runBulkAction } from '@/lib/action';
import * as api from './api';
import type { ApplicantFields, ApplicationAddress } from './types';
import { paths } from '@/lib/routes';

// An application's status and archive state also show on its due-diligence file.
const PATHS = [paths.applications, paths.dd];

export async function setApplicationStatusAction(id: string, status: string) {
  return runAction(() => api.apiSetApplicationStatus(id, status), PATHS);
}

export async function updateApplicantAction(id: string, fields: ApplicantFields) {
  return runAction(() => api.apiUpdateApplicant(id, fields), PATHS);
}

export async function updateApplicationDetailsAction(id: string, details: api.ApplicationDetails) {
  return runAction(() => api.apiUpdateApplicationDetails(id, details), PATHS);
}

export async function updateApplicationAddressAction(id: string, address: ApplicationAddress) {
  return runAction(() => api.apiUpdateApplicationAddress(id, address), PATHS);
}

export async function archiveApplicationAction(id: string) {
  return runAction(() => api.apiArchiveApplication(id), PATHS);
}

export async function unarchiveApplicationAction(id: string) {
  return runAction(() => api.apiUnarchiveApplication(id), PATHS);
}

export async function deleteApplicationAction(id: string) {
  return runAction(() => api.apiDeleteApplication(id), PATHS);
}

export async function forceDeleteApplicationAction(id: string) {
  return runAction(() => api.apiForceDeleteApplication(id), PATHS);
}

export async function bulkArchiveApplicationsAction(ids: string[]) {
  return runBulkAction(ids, api.apiArchiveApplication, PATHS);
}

export async function bulkUnarchiveApplicationsAction(ids: string[]) {
  return runBulkAction(ids, api.apiUnarchiveApplication, PATHS);
}

export async function updateTellerApplicationAction(id: string, data: api.TellerApplicationUpdate) {
  return runAction(() => api.apiUpdateTellerApplication(id, data), PATHS);
}
