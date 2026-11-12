'use server';

import { runAction, runActionWithResult } from '@/lib/action';
import * as api from './api';
import type { RegionalOfficeInput } from './types';
import { paths } from '@/lib/routes';

const PATHS = [paths.branches];

export async function resendBranchUserSetupAction(userId: string) {
  return runAction(() => api.apiResendBranchUserSetup(userId), PATHS);
}

export async function verifyBranchUserAction(userId: string) {
  return runAction(() => api.apiVerifyBranchUser(userId), PATHS);
}

export async function generateBranchUserPasswordAction(userId: string) {
  return runActionWithResult(() => api.apiGenerateBranchUserPassword(userId), PATHS);
}

export async function createRegionalOfficeAction(data: RegionalOfficeInput) {
  return runAction(() => api.apiCreateRegionalOffice(data), PATHS);
}

export async function updateRegionalOfficeAction(id: string, data: RegionalOfficeInput) {
  return runAction(() => api.apiUpdateRegionalOffice(id, data), PATHS);
}

export async function deleteRegionalOfficeAction(id: string) {
  return runAction(() => api.apiDeleteRegionalOffice(id), PATHS);
}
