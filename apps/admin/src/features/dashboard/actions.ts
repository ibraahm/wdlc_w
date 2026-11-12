'use server';

import { runActionWithResult } from '@/lib/action';
import { apiAdminSearch } from './api';

export async function adminSearchAction(q: string) {
  return runActionWithResult(async () => (await apiAdminSearch(q)).results);
}
