import type { ReactNode } from 'react';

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
