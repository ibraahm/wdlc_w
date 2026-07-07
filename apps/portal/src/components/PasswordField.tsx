'use client';

import { useState } from 'react';

// Mirrors the backend password policy (portal-auth.dto.ts): 10+ chars with
// upper, lower, digit and a special character, drawn only from this set.
const RULES: { label: string; test: (v: string) => boolean }[] = [
  { label: 'At least 10 characters', test: (v) => v.length >= 10 },
  { label: 'An uppercase letter (A–Z)', test: (v) => /[A-Z]/.test(v) },
  { label: 'A lowercase letter (a–z)', test: (v) => /[a-z]/.test(v) },
  { label: 'A number (0–9)', test: (v) => /\d/.test(v) },
  { label: 'A special character (@ $ ! % * ? & ^ # - _)', test: (v) => /[@$!%*?&^#\-_]/.test(v) },
];
const ALLOWED_CHARS = /^[A-Za-z\d@$!%*?&^#\-_]*$/;

type Props = {
  id: string;
  name: string;
  label: string;
  /** Optional element rendered to the right of the label (e.g. a "Forgot password?" link). */
  labelRight?: React.ReactNode;
  autoComplete: string;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  /** Controlled value — required when showRequirements is on. */
  value?: string;
  onChange?: (value: string) => void;
  /** Show the live requirements checklist while the user types a new password. */
  showRequirements?: boolean;
};

/**
 * Password input with a show/hide toggle and (optionally) a live checklist of
 * the password rules the backend actually enforces — so people see what's
 * missing while they type instead of after a failed submit.
 */
export default function PasswordField({
  id, name, label, labelRight, autoComplete, placeholder, required, minLength, value, onChange, showRequirements,
}: Props) {
  const [visible, setVisible] = useState(false);
  const controlled = value !== undefined;
  const typing = controlled && value.length > 0;
  const badChars = typing && !ALLOWED_CHARS.test(value);

  return (
    <div className="auth-field">
      {labelRight ? (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label htmlFor={id} className="auth-label">{label}</label>
          {labelRight}
        </div>
      ) : (
        <label htmlFor={id} className="auth-label">{label}</label>
      )}
      <div style={{ position: 'relative' }}>
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
          minLength={minLength}
          {...(controlled ? { value, onChange: (e) => onChange?.(e.target.value) } : {})}
          className="auth-input"
          style={{ paddingRight: '56px' }}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          style={{
            position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)',
            background: 'none', border: 0, cursor: 'pointer', padding: '10px 4px',
            color: 'var(--gold)', fontSize: '0.78rem', fontWeight: 600, letterSpacing: '0.04em',
          }}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {showRequirements && typing && (
        <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
          {RULES.map((rule) => {
            const ok = rule.test(value);
            return (
              <li key={rule.label} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: ok ? '#166534' : 'var(--muted)' }}>
                <span aria-hidden style={{ width: '14px', flexShrink: 0 }}>{ok ? '✓' : '○'}</span>
                {rule.label}
              </li>
            );
          })}
          {badChars && (
            <li style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#7f1d1d' }}>
              <span aria-hidden style={{ width: '14px', flexShrink: 0 }}>✕</span>
              Only letters, numbers, and @ $ ! % * ? &amp; ^ # - _ can be used.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
