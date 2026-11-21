'use client';

// Toasts and the confirm dialog, as seen by a screen: the two hooks. They are
// apart from the provider (Feedback.tsx) so a screen that asks for a
// confirmation does not carry the dialog's markup in its own bundle.
import { createContext, useContext } from 'react';

export type ToastVariant = 'success' | 'error' | 'info';
export type ConfirmOptions = {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

export type FeedbackApi = {
  toast: (message: string, variant?: ToastVariant) => void;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
};

export const FeedbackContext = createContext<FeedbackApi | null>(null);

export function useToast(): FeedbackApi['toast'] {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error('useToast must be used within FeedbackProvider');
  return ctx.toast;
}

export function useConfirm(): FeedbackApi['confirm'] {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error('useConfirm must be used within FeedbackProvider');
  return ctx.confirm;
}
