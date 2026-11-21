import type { ReactNode } from 'react';
import { Alert } from './ui/Alert';
import { cx } from './ui/cx';

export type PageHead = { title: string; description?: ReactNode };

/** Page title, what the page is for, and the page's main action on the right. */
export function PageHeader({ title, description, actions }: PageHead & { actions?: ReactNode }) {
  return (
    <header className="page-head">
      <div className="min-w-0 flex-1 basis-80">
        <h1 className="page-title">{title}</h1>
        {description && <p className="page-desc">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function ErrorBox({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Alert tone="danger" className={className}>
      {children}
    </Alert>
  );
}

/** One headline number with its caption. */
export function StatCard({ label, value, sub, compact }: { label: string; value: ReactNode; sub?: ReactNode; compact?: boolean }) {
  return (
    <div className={cx('stat', compact && 'stat-compact')}>
      <StatBody label={label} value={value} sub={sub} />
    </div>
  );
}

/** The inside of a StatCard, for a stat that is a link. */
export function StatBody({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </>
  );
}
