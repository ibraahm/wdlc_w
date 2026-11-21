import type { ReactNode } from 'react';
import Link from 'next/link';
import { cx } from './cx';

type LinkTab = { href: string; label: ReactNode; count?: number };

/** Tabs that are links to other pages; `current` is the href of the page being shown. */
export default function LinkTabs({ items, current, label, className }: { items: LinkTab[]; current: string | undefined; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={cx('tabs', className)}>
      {items.map((t) => (
        <Link key={t.href} href={t.href} className="tab" aria-current={t.href === current ? 'page' : undefined}>
          {t.label}
          {t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
