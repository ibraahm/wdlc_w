'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { Button } from './Button';
import { StatusDot, type Tone } from './Status';
import { FeedbackContext, type ConfirmOptions, type FeedbackApi, type ToastVariant } from './use-feedback';

type ToastItem = { id: number; message: string; variant: ToastVariant };

const TOAST_TONE: Record<ToastVariant, Tone> = { success: 'success', error: 'danger', info: 'info' };

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{ opts: ConfirmOptions; resolve: (v: boolean) => void } | null>(null);
  const idRef = useRef(0);

  const toast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4500);
  }, []);

  const confirm = useCallback(
    (opts: ConfirmOptions) => new Promise<boolean>((resolve) => setConfirmState({ opts, resolve })),
    [],
  );

  const close = (result: boolean) => {
    setConfirmState((s) => {
      s?.resolve(result);
      return null;
    });
  };

  const api = useMemo<FeedbackApi>(() => ({ toast, confirm }), [toast, confirm]);

  return (
    <FeedbackContext.Provider value={api}>
      {children}

      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col items-end gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.variant === 'error' ? 'alert' : 'status'}
            className="menu pointer-events-auto flex w-full max-w-sm items-start gap-3 px-4 py-3"
          >
            <span className="mt-[7px]"><StatusDot tone={TOAST_TONE[t.variant]} /></span>
            {t.message}
          </div>
        ))}
      </div>

      {confirmState && (
        <div className="backdrop z-[110] flex items-center justify-center p-4" onClick={() => close(false)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            className="menu w-full max-w-sm p-6"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => { if (e.key === 'Escape') close(false); }}
          >
            <h2 id="confirm-title" className="card-title">{confirmState.opts.title ?? 'Please confirm'}</h2>
            <p id="confirm-message" className="mt-2 text-muted">{confirmState.opts.message}</p>
            <div className="form-actions mt-6 justify-end">
              <Button variant="secondary" onClick={() => close(false)}>
                {confirmState.opts.cancelLabel ?? 'Cancel'}
              </Button>
              <Button variant={confirmState.opts.danger ? 'danger' : 'primary'} autoFocus onClick={() => close(true)}>
                {confirmState.opts.confirmLabel ?? 'Confirm'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}
