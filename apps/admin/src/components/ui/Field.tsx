import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cx } from './cx';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cx('input', className)} {...props} />;
});

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx('input', className)} {...props} />;
}

type FieldProps = {
  label: ReactNode;
  help?: ReactNode;
  error?: ReactNode;
  /** Keep the label for screen readers only (toolbars); 'desktop' hides it where a header row names the columns. */
  labelHidden?: boolean | 'desktop';
  /** A button that sits on the control's row. */
  trailing?: ReactNode;
  /** Classes for the field wrapper (grid placement, width). */
  className?: string;
  /** Classes for the control itself. */
  controlClassName?: string;
};

type Control =
  | ({ as?: 'input' } & InputHTMLAttributes<HTMLInputElement>)
  | ({ as: 'select' } & SelectHTMLAttributes<HTMLSelectElement>)
  | ({ as: 'textarea' } & TextareaHTMLAttributes<HTMLTextAreaElement>);

/** A labelled control with optional help and error text; `as` picks input (default), select or textarea. */
export function Field({ label, help, error, labelHidden, trailing, className, controlClassName, as: Tag = 'input', id, ...props }: FieldProps & Control) {
  const auto = useId();
  const fieldId = id ?? auto;
  // One implementation for the three tags; the Control union has already matched the props to `as`.
  const Control = Tag as 'input';
  const control = (
    <Control
      id={fieldId}
      className={cx('input', controlClassName)}
      aria-describedby={cx(!!help && `${fieldId}-help`, !!error && `${fieldId}-error`) || undefined}
      aria-invalid={error ? true : undefined}
      {...(props as InputHTMLAttributes<HTMLInputElement>)}
    />
  );
  return (
    <div className={cx('min-w-0', className)}>
      <label htmlFor={fieldId} className={cx('field-label', labelHidden === true && 'sr-only', labelHidden === 'desktop' && 'lg:sr-only')}>
        {label}
      </label>
      {trailing ? <div className="field-row">{control}{trailing}</div> : control}
      {help && <p id={`${fieldId}-help`} className="field-help">{help}</p>}
      {error && <p id={`${fieldId}-error`} role="alert" className="field-error mt-1.5">{error}</p>}
    </div>
  );
}
