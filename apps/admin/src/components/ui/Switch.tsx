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
