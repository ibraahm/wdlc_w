import type { ReactNode } from 'react';
import { cx } from './cx';

export type TabItem<T extends string = string> = { id: T; label: ReactNode; count?: number };

/** Underlined tabs that switch a panel on the same page. Tabs that are links to other pages are LinkTabs. */
export function Tabs<T extends string>({ items, value, onChange, label, className }: { items: TabItem<T>[]; value: T; onChange: (id: T) => void; label: string; className?: string }) {
  return (
    <div role="tablist" aria-label={label} className={cx('tabs', className)}>
      {items.map((t) => (
        <button key={t.id} type="button" role="tab" className="tab" aria-selected={t.id === value} onClick={() => onChange(t.id)}>
          {t.label}
          {t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
