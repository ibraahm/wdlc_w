'use server';

import { CACHE_TAGS } from '@wdlc/shared/public-site/revalidation';
import { runAction } from '@/lib/action';
import { revalidatePublicSite } from '@/lib/public-site';
import * as api from './api';
import type { NetworkCountry } from './types';
import { paths } from '@/lib/routes';

const PATHS = [paths.network];

function publish(change: () => Promise<unknown>) {
  return runAction(async () => {
    await change();
    await revalidatePublicSite(CACHE_TAGS.network);
  }, PATHS);
}

export async function createNetworkCountryAction(data: Partial<NetworkCountry>) {
  return publish(() => api.apiCreateNetworkCountry(data));
}

export async function updateNetworkCountryAction(id: string, data: Partial<NetworkCountry>) {
  return publish(() => api.apiUpdateNetworkCountry(id, data));
}

export async function deleteNetworkCountryAction(id: string) {
  return publish(() => api.apiDeleteNetworkCountry(id));
}
