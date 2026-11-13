'use server';

import { CACHE_TAGS } from '@wdlc/shared/public-site/revalidation';
import { runAction } from '@/lib/action';
import { revalidatePublicSite } from '@/lib/public-site';
import { apiSetSetting } from './api';
import { paths } from '@/lib/routes';

const PATHS = [paths.settings];

export async function saveSettingsAction(entries: { key: string; value: unknown }[]) {
  return runAction(async () => {
    await Promise.all(entries.map(({ key, value }) => apiSetSetting(key, value)));
    await revalidatePublicSite(CACHE_TAGS.settings);
  }, PATHS);
}

/** A raw key/value pair from the advanced editor; not announced to the public site. */
export async function addSettingAction(key: string, value: string) {
  return runAction(() => apiSetSetting(key, value), PATHS);
}
