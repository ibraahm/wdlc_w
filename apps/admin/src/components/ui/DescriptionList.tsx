import type { ReactNode } from 'react';
import { cx } from './cx';

/** Label/value pairs in two columns; `wide` values take the full width. */
export function DescriptionList({ items }: { items: { term: string; value: ReactNode; wide?: boolean }[] }) {
  return (
    <dl className="dl">
      {items.map((item) => (
        <div key={item.term} className={cx('min-w-0', item.wide && 'dl-wide')}>
          <dt>{item.term}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
