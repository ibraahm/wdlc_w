import { useState } from 'react';
import { useConfirm } from '@/components/ui/use-feedback';
import type { ActionResult } from './action';
import { useAction } from './use-action';

type Action = () => Promise<ActionResult<unknown>>;

/**
 * State for a list whose rows are edited in place: a "new" form above the
 * list, one row open for editing at a time, and delete behind a confirmation.
 * A form closes when its save succeeds and stays open with the error otherwise.
 */
export function useInlineEditor() {
  const { run, pending, error } = useAction();
  const confirm = useConfirm();
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  return {
    pending,
    error,
    creating,
    editingId,
    startCreating: () => setCreating(true),
    cancelCreating: () => setCreating(false),
    startEditing: (id: string) => setEditingId(id),
    cancelEditing: () => setEditingId(null),
    create: (action: Action) => run(action, { onDone: () => setCreating(false) }),
    update: (action: Action) => run(action, { onDone: () => setEditingId(null) }),
    async remove(dialog: { title: string; message: string; confirmLabel: string }, action: Action) {
      if (await confirm({ ...dialog, danger: true })) run(action);
    },
  };
}
