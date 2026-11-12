'use server';

import { runAction } from '@/lib/action';
import * as api from './api';
import type { Partner } from './types';
import { paths } from '@/lib/routes';

const PATHS = [paths.partners];

export async function createPartnerAction(data: Partial<Partner>) {
  return runAction(() => api.apiCreatePartner(data), PATHS);
}

export async function updatePartnerAction(id: string, data: Partial<Partner>) {
  return runAction(() => api.apiUpdatePartner(id, data), PATHS);
}

export async function deletePartnerAction(id: string) {
  return runAction(() => api.apiDeletePartner(id), PATHS);
}
