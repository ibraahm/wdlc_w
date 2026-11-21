import type { ReactNode } from 'react';
import { cx } from './cx';

export type Tone = 'neutral' | 'info' | 'gold' | 'success' | 'warning' | 'danger';

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx('badge', `badge-${tone}`, className)}>{children}</span>;
}

/** Coloured dot; pass `label` when the colour is the only place the status is shown. */
export function StatusDot({ tone, label }: { tone: Tone; label?: string }) {
  return (
    <span className={`dot dot-${tone}`} aria-hidden={label ? undefined : true}>
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
