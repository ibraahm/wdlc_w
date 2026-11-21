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

export function Switch({
  checked,
  onChange,
  label,
  labelHidden,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  labelHidden?: boolean;
  disabled?: boolean;
}) {
  return (
    <button type="button" role="switch" className="switch" aria-checked={checked} aria-label={labelHidden ? label : undefined} disabled={disabled} onClick={() => onChange(!checked)}>
      <span className="switch-track" />
      {!labelHidden && label}
    </button>
  );
}
