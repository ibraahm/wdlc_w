import type { ReactNode } from 'react';
import { cx } from './cx';

export function Card({
  title,
  description,
  actions,
  flush,
  clip = flush,
  className,
  children,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** No body padding (tables and lists that run edge to edge). */
  flush?: boolean;
  /** Set false on a flush card that holds a sticky element, which clipping would pin in place. */
  clip?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section className={cx('card', clip && 'card-clip', className)}>
      {(title || actions) && (
        <header className="card-head">
          <div className="min-w-0 flex-1 basis-40">
            <h2 className="card-title">{title}</h2>
            {description && <p className="card-desc">{description}</p>}
          </div>
          {actions && <div className="page-actions">{actions}</div>}
        </header>
      )}
      {flush ? children : <div className="card-body">{children}</div>}
    </section>
  );
}

/** A row of search and filters above a list. */
export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('toolbar', className)}>{children}</div>;
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="empty">
      <h2 className="card-title">{title}</h2>
      {description && <p className="mt-1.5 max-w-md text-muted">{description}</p>}
    </div>
  );
}
