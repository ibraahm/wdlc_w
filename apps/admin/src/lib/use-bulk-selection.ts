import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useConfirm, useToast, type ConfirmOptions } from '@/components/ui/use-feedback';
import type { ActionResult } from './action';

/**
 * Checkbox selection over a list plus the bulk actions run on it. `noun` names
 * one item ("submission") for the result toast.
 */
export function useBulkSelection(noun: string) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  /** Ticks or unticks every id in `ids`, leaving the rest of the selection alone. */
  function setAll(ids: string[], on: boolean) {
    setPicked((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });
  }

  const toggle = (id: string) => setAll([id], !picked.has(id));
  const clear = () => setPicked(new Set());

  /** Runs `action` on `ids` (the selection by default), asking first when `confirmFirst` is given. */
  async function runBulk(
    action: (ids: string[]) => Promise<ActionResult>,
    verb: string,
    { ids = Array.from(picked), confirmFirst }: { ids?: string[]; confirmFirst?: ConfirmOptions } = {},
  ) {
    if (ids.length === 0) return;
    if (confirmFirst && !(await confirm(confirmFirst))) return;
    startTransition(async () => {
      const res = await action(ids);
      if (res.ok) toast(`${verb} ${ids.length} ${noun}${ids.length === 1 ? '' : 's'}`, 'success');
      else toast(res.error, 'error');
      clear();
      router.refresh();
    });
  }

  return { picked, toggle, setAll, clear, runBulk, pending };
}
