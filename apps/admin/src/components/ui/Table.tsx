import type { ReactNode } from 'react';
import { cx } from './cx';

/** A column that only appears from a breakpoint up, so a phone shows the essentials. Use on the th and its td. */
export const FROM_SM = 'hidden sm:table-cell';
export const FROM_MD = 'hidden md:table-cell';
export const FROM_LG = 'hidden lg:table-cell';

export type Column = { label: string; className?: string; labelHidden?: boolean };

/** Table with the standard header; rows are plain tr/td. When it cannot fit it scrolls sideways inside its card, or stacks with `stack`. */
export function Table({
  columns,
  caption,
  stack,
  className,
  children,
}: {
  columns: Column[];
  caption: string;
  /** On a phone, show each row as a block with its cells one under another instead of scrolling sideways. */
  stack?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="table-wrap">
      <table className={cx('table', stack && 'table-stack', className)}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.label} scope="col" className={c.className}>
                {c.labelHidden ? <span className="sr-only">{c.label}</span> : c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
