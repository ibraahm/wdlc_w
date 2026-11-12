'use server';

import { runAction } from '@/lib/action';
import * as api from './api';
import type { NewsPostInput } from './types';
import { paths } from '@/lib/routes';

const PATHS = [paths.news];

export async function createNewsPostAction(data: NewsPostInput) {
  return runAction(() => api.apiCreateNewsPost(data), PATHS);
}

export async function updateNewsPostAction(id: string, data: Partial<NewsPostInput>) {
  return runAction(() => api.apiUpdateNewsPost(id, data), PATHS);
}

export async function deleteNewsPostAction(id: string) {
  return runAction(() => api.apiDeleteNewsPost(id), PATHS);
}
