import type { ButtonHTMLAttributes } from 'react';
import { cx } from './cx';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'quiet' | 'success';
  size?: 'sm' | 'icon';
  /** Red text on a secondary or quiet button (delete, deactivate). */
  destructive?: boolean;
  block?: boolean;
};

export function Button({ variant = 'primary', size, destructive, block, className, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx('btn', `btn-${variant}`, size && `btn-${size}`, destructive && 'btn-destructive', block && 'btn-block', className)}
      {...props}
    />
  );
}
