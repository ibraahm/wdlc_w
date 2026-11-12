'use client';

import { useState } from 'react';
import { useAction } from '@/lib/use-action';
import Link from 'next/link';
import { forgotPasswordAction } from '@/features/auth/actions';
import MathChallengeField from '@/features/auth/MathChallengeField';
import { paths } from '@/lib/routes';

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const { run, pending: isPending, error } = useAction();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    run(() => forgotPasswordAction(formData), { onDone: () => setSent(true), refresh: false });
  }

  if (sent) {
    return (
      <div style={{ textAlign: 'center', padding: '16px 0' }}>
        <div className="auth-success" style={{ marginBottom: '20px' }}>If an account exists, reset instructions have been sent.</div>
        <Link href={paths.login} className="auth-link" style={{ fontSize: '0.82rem' }}>Back to sign in</Link>
      </div>
    );
  }

  return (
    <>
      <p className="auth-title">Reset your password</p>

      {error && <div className="auth-error" style={{ marginBottom: '20px' }}>{error}</div>}

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="auth-field">
          <label htmlFor="email" className="auth-label">Email address</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="auth-input" placeholder="name@worlddirectlink.com" />
        </div>
        <MathChallengeField context="admin_forgot_password" />
        <button type="submit" disabled={isPending} className="auth-submit">
          {isPending ? 'Sending…' : 'Send Reset Link'}
        </button>
      </form>

      <p className="auth-footer">
        <Link href={paths.login} className="auth-link">Back to sign in</Link>
      </p>
    </>
  );
}
