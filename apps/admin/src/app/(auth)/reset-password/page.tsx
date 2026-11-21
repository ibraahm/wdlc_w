'use client';

import { useState } from 'react';
import { useAction } from '@/lib/use-action';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { resetPasswordAction } from '@/features/auth/actions';
import { ADMIN_PASSWORD_HINT, ADMIN_PASSWORD_MIN_LENGTH } from '@/features/auth/password';
import { paths } from '@/lib/paths';
import { AUTH_FORM, AuthFooterLink, AuthHeading } from '@/components/auth';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Alert';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [success, setSuccess] = useState(false);
  const { run, pending: isPending, error } = useAction();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set('token', token);
    run(() => resetPasswordAction(formData), { onDone: () => setSuccess(true), refresh: false });
  }

  if (!token) {
    return (
      <>
        <Alert tone="danger">Invalid or missing reset token.</Alert>
        <AuthFooterLink href={paths.forgotPassword}>Request a new link</AuthFooterLink>
      </>
    );
  }

  if (success) {
    return (
      <>
        <Alert tone="success">Password updated successfully.</Alert>
        <AuthFooterLink href={paths.login}>Sign in</AuthFooterLink>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Set new password" />

      <Alert tone="danger" className="mb-5">{error}</Alert>

      <form onSubmit={handleSubmit} className={AUTH_FORM}>
        <input type="hidden" name="token" value={token} />
        <Field id="newPassword" name="newPassword" type="password" label="New password" required minLength={ADMIN_PASSWORD_MIN_LENGTH} autoComplete="new-password" help={ADMIN_PASSWORD_HINT} />
        <Field id="confirmPassword" name="confirmPassword" type="password" label="Confirm new password" required minLength={ADMIN_PASSWORD_MIN_LENGTH} autoComplete="new-password" />
        <Button type="submit" block disabled={isPending}>
          {isPending ? 'Updating…' : 'Update Password'}
        </Button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<p className="py-6 text-center text-base text-muted">Loading…</p>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
