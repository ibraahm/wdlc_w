import type { ReactNode } from 'react';
import { cx } from './cx';

/** A short error beside the control it concerns. */
export function ErrorText({ children, className }: { children: ReactNode; className?: string }) {
  if (!children) return null;
  return <p role="alert" className={cx('field-error', className)}>{children}</p>;
}
