import { useToast } from '@/components/ui/Feedback';
import type { ActionResult } from './action';
import { useAction } from './use-action';

/** `useAction`, plus `runWithToast` which also announces the outcome as a toast. */
export function useToastAction() {
  const action = useAction();
  const toast = useToast();

  function runWithToast<T>(call: () => Promise<ActionResult<T>>, success: string, onDone?: (data: T) => void) {
    action.run(call, {
      onDone: (data) => {
        toast(success, 'success');
        onDone?.(data);
      },
      onError: (message) => {
        action.setError(message);
        toast(message, 'error');
      },
    });
  }

  return { ...action, runWithToast };
}
