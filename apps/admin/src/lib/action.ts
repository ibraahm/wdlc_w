import { revalidatePath } from 'next/cache';

/** What every server action returns to the browser. */
export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

export const fail = (error: string): ActionResult<never> => ({ ok: false, error });

const message = (err: unknown) => (err instanceof Error ? err.message : 'Request failed');

/**
 * Runs the body of a server action: a thrown error (including "Not
 * authenticated" from the backend client) becomes `{ ok: false, error }`, and
 * on success every route subtree in `revalidate` is refreshed. What `fn`
 * resolves to is sent back to the browser.
 */
export async function runActionWithResult<T>(
  fn: () => Promise<T>,
  revalidate: readonly string[] = [],
): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    revalidate.forEach((path) => revalidatePath(path, 'layout'));
    return { ok: true, data };
  } catch (err) {
    return fail(message(err));
  }
}

/** Same, for the usual action whose only answer is "done". */
export function runAction(fn: () => Promise<unknown>, revalidate: readonly string[] = []): Promise<ActionResult> {
  return runActionWithResult(async () => {
    await fn();
  }, revalidate);
}

const BULK_LIMIT = 200;

/** Applies `fn` to each id; one failure doesn't stop the rest. */
export async function runBulkAction(
  ids: string[],
  fn: (id: string) => Promise<unknown>,
  revalidate: readonly string[],
): Promise<ActionResult> {
  if (ids.length > BULK_LIMIT) return fail(`Too many at once (max ${BULK_LIMIT}).`);
  const results = await Promise.allSettled(ids.map(fn));
  revalidate.forEach((path) => revalidatePath(path, 'layout'));
  const failed = results.filter((r) => r.status === 'rejected').length;
  return failed ? fail(`${failed} of ${ids.length} failed.`) : { ok: true, data: undefined };
}
