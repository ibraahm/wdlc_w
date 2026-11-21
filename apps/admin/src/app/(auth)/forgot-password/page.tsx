'use client';

import { useState } from 'react';
import { useAction } from '@/lib/use-action';
import { forgotPasswordAction } from '@/features/auth/actions';
import MathChallengeField from '@/features/auth/MathChallengeField';
import { paths } from '@/lib/paths';
import { AUTH_FORM, AuthFooterLink, AuthHeading } from '@/components/auth';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Alert';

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
      <>
        <Alert tone="success">If an account exists, reset instructions have been sent.</Alert>
        <AuthFooterLink href={paths.login}>Back to sign in</AuthFooterLink>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Reset your password" />

      <Alert tone="danger" className="mb-5">{error}</Alert>

      <form onSubmit={handleSubmit} className={AUTH_FORM}>
        <Field id="email" name="email" type="email" label="Email address" required autoComplete="email" placeholder="name@worlddirectlink.com" />
        <MathChallengeField context="admin_forgot_password" />
        <Button type="submit" block disabled={isPending}>
          {isPending ? 'Sending…' : 'Send Reset Link'}
        </Button>
      </form>

      <AuthFooterLink href={paths.login}>Back to sign in</AuthFooterLink>
    </>
  );
}
