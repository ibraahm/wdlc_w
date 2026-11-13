'use server';

import { runAction } from '@/lib/action';
import * as api from './api';
import type { RegionalOfficeInput } from './types';
import { paths } from '@/lib/routes';

const PATHS = [paths.branches];

export async function createRegionalOfficeAction(data: RegionalOfficeInput) {
  return runAction(() => api.apiCreateRegionalOffice(data), PATHS);
}

export async function updateRegionalOfficeAction(id: string, data: RegionalOfficeInput) {
  return runAction(() => api.apiUpdateRegionalOffice(id, data), PATHS);
}

export async function deleteRegionalOfficeAction(id: string) {
  return runAction(() => api.apiDeleteRegionalOffice(id), PATHS);
}
