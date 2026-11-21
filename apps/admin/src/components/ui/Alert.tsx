import type { ReactNode } from 'react';
import { cx } from './cx';

/** Inline message; renders nothing without content. Errors are announced at once, the rest politely. */
export function Alert({ tone = 'info', children, className }: { tone?: 'info' | 'success' | 'warning' | 'danger'; children: ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cx('alert', `alert-${tone}`, className)}>
      {children}
    </div>
  );
}
