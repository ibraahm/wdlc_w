'use client';

import { useRef } from 'react';

const LENGTH = 6;

/**
 * Six single-digit boxes for an authenticator code. Typing advances, Backspace
 * steps back, and pasting (or iOS/Android one-time-code autofill into the first
 * box) spreads the digits. Calls onComplete once all six are filled.
 */
export default function CodeInput({
  value,
  onChange,
  onComplete,
  disabled,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function commit(next: string, focusIndex: number) {
    const digits = next.replace(/\D/g, '').slice(0, LENGTH);
    onChange(digits);
    refs.current[Math.min(focusIndex, LENGTH - 1)]?.focus();
    if (digits.length === LENGTH) onComplete?.(digits);
  }

  function handleInput(i: number, raw: string) {
    const typed = raw.replace(/\D/g, '');
    if (!typed) return;
    // Multiple digits land here on paste/autofill - fill forward from this box.
    commit(value.slice(0, i) + typed, i + typed.length);
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (value[i]) commit(value.slice(0, i) + value.slice(i + 1), i);
      else if (i > 0) commit(value.slice(0, i - 1) + value.slice(i), i - 1);
    } else if (e.key === 'ArrowLeft' && i > 0) {
      refs.current[i - 1]?.focus();
    } else if (e.key === 'ArrowRight' && i < LENGTH - 1) {
      refs.current[i + 1]?.focus();
    }
  }

  return (
    <div className="flex justify-between gap-2" role="group" aria-label="6-digit authentication code">
      {Array.from({ length: LENGTH }, (_, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          value={value[i] ?? ''}
          onChange={(e) => handleInput(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={i === 0 ? LENGTH : 1}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          aria-label={`Digit ${i + 1}`}
          className="h-12 w-0 min-w-0 flex-1 rounded-lg border border-gray-300 bg-white text-center text-xl font-semibold tabular-nums text-gray-900 caret-transparent transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50"
        />
      ))}
    </div>
  );
}
