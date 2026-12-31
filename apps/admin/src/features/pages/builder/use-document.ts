import { useCallback, useState } from 'react';
import type { PageDocument } from '@wdlc/shared/pages/blocks';

type History = { past: PageDocument[]; doc: PageDocument; future: PageDocument[]; stamp: string | null; at: number };

const KEEP = 100;
/** Changes carrying the same stamp within this long are one undo step (typing in a field). */
const MERGE_MS = 1500;

/** The document being edited, with undo and redo. */
export function useDocument(initial: PageDocument) {
  const [history, setHistory] = useState<History>({ past: [], doc: initial, future: [], stamp: null, at: 0 });

  /** `stamp` names what is being edited (a node and field), so a run of keystrokes there undoes together. */
  const apply = useCallback((change: (doc: PageDocument) => PageDocument, stamp?: string) => {
    setHistory((h) => {
      const doc = change(h.doc);
      if (doc === h.doc) return h;
      const now = Date.now();
      const merge = !!stamp && stamp === h.stamp && now - h.at < MERGE_MS;
      return { past: merge ? h.past : [...h.past.slice(-(KEEP - 1)), h.doc], doc, future: [], stamp: stamp ?? null, at: now };
    });
  }, []);

  const undo = useCallback(() => setHistory((h) => (h.past.length
    ? { past: h.past.slice(0, -1), doc: h.past[h.past.length - 1], future: [h.doc, ...h.future], stamp: null, at: 0 }
    : h)), []);

  const redo = useCallback(() => setHistory((h) => (h.future.length
    ? { past: [...h.past, h.doc], doc: h.future[0], future: h.future.slice(1), stamp: null, at: 0 }
    : h)), []);

  return { doc: history.doc, apply, undo, redo, canUndo: history.past.length > 0, canRedo: history.future.length > 0 };
}
