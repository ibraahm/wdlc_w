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

/** Save button for a field that saves on its own: quiet until the field is edited, confirms briefly after saving. */
export function SaveButton({ dirty, pending, saved, onClick, size }: { dirty: boolean; pending: boolean; saved: boolean; onClick: () => void; size?: 'sm' }) {
  return (
    <Button variant={saved ? 'success' : dirty ? 'primary' : 'secondary'} size={size} onClick={onClick} disabled={pending || (!dirty && !saved)}>
      {pending ? 'Saving…' : saved ? 'Saved' : 'Save'}
    </Button>
  );
}
