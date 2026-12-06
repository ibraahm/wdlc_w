import { ANNOUNCEMENT_KEYS, readAnnouncements, type Announcement } from '@wdlc/shared/public-site/settings';
import { getCmsSetting } from './cms';

/**
 * The site notices the admin has saved. Both keys are read because a database
 * saved before the console wrote a list may still hold the single older object.
 */
export async function getAnnouncements(): Promise<Announcement[]> {
  const [list, legacy] = await Promise.all([
    getCmsSetting<unknown>(ANNOUNCEMENT_KEYS.list, null),
    getCmsSetting<unknown>(ANNOUNCEMENT_KEYS.legacySingle, null),
  ]);
  return readAnnouncements(list, legacy);
}
