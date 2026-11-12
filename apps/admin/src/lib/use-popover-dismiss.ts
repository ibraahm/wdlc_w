import { useEffect, type RefObject } from 'react';

/** While `open`, closes a popover on Escape or on a click outside all of `refs`. */
export function usePopoverDismiss(refs: RefObject<HTMLElement>[], open: boolean, close: () => void): void {
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!refs.some((ref) => ref.current?.contains(e.target as Node))) close();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') close();
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
    // `refs` and `close` are recreated every render; the listeners only need rebinding when the popover opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
}
