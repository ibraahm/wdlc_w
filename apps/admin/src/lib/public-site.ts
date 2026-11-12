import { REVALIDATE_PATH, REVALIDATE_TOKEN_HEADER, type CacheTag } from '@wdlc/shared/public-site/revalidation';
import { REVALIDATE_SECRET, WEB_URL_FOR_SERVER } from './env';

// The public website is a separate Next app, so revalidatePath in the admin
// only refreshes the admin. Ping the web app's revalidate webhook so
// admin-driven public changes appear on the live site immediately instead of
// waiting on its 60s ISR cache. The `tag` selects which tagged fetch to bust.
// Best-effort: if the web URL/secret isn't configured, or the ping fails, the
// web's own 60s revalidation still catches up.
export async function revalidatePublicSite(tag: CacheTag): Promise<void> {
  if (!WEB_URL_FOR_SERVER) return;
  try {
    await fetch(`${WEB_URL_FOR_SERVER.replace(/\/$/, '')}${REVALIDATE_PATH}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(REVALIDATE_SECRET ? { [REVALIDATE_TOKEN_HEADER]: REVALIDATE_SECRET } : {}),
      },
      body: JSON.stringify({ tag }),
      cache: 'no-store',
    });
  } catch {
    // best-effort, see above
  }
}
