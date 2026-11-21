'use client';

import { useId, type ReactNode } from 'react';

// Small presentational building blocks for the agent application form, split
// out of AgentApplicationForm.tsx to keep that file focused on form state.

export function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id}>
      <span id={id} className="label">
        {label}{required && ' *'}
      </span>
      {children}
    </div>
  );
}

export function YesNo({ name, value, onChange }: { name: string; value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-6">
      <label className="choice">
        <input type="radio" name={name} checked={value === true} onChange={() => onChange(true)} /> Yes
      </label>
      <label className="choice">
        <input type="radio" name={name} checked={value === false} onChange={() => onChange(false)} /> No
      </label>
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="stepper">
      {steps.map((label, i) => (
        <li key={label} className={i < current ? 'is-done' : undefined} aria-current={i === current ? 'step' : undefined}>
          <b>{i < current ? '✓' : i + 1}</b>
          <span>{label}</span>
        </li>
      ))}
    </ol>
  );
}
