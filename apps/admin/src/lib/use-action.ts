import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { ActionResult } from './action';

type RunOptions<T> = {
  /** Runs after a successful call, before the page data is refreshed. */
  onDone?: (data: T) => void;
  /** Takes the failure message instead of the hook's `error` (e.g. to show a toast). */
  onError?: (message: string) => void;
  /** Set false when the caller updates its own state and the page needs no refetch. */
  refresh?: boolean;
};

/**
 * Calls server actions from a client component: tracks the pending state,
 * keeps the last failure message, and refreshes the page data on success.
 */
export function useAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');

  function run<T>(action: () => Promise<ActionResult<T>>, { onDone, onError = setError, refresh = true }: RunOptions<T> = {}) {
    setError('');
    startTransition(async () => {
      const res = await action();
      if (!res.ok) {
        onError(res.error);
        return;
      }
      onDone?.(res.data);
      if (refresh) router.refresh();
    });
  }

  return { run, pending, error, setError };
}
