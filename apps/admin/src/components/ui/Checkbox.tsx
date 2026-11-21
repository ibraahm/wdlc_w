import type { InputHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';

export function Checkbox({ label, labelHidden, className, ...props }: { label: ReactNode; labelHidden?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  return (
    <label className={cx('check', className)}>
      <input type="checkbox" {...props} />
      <span className={cx(labelHidden && 'sr-only')}>{label}</span>
    </label>
  );
}
