'use client';

import { useRef, useState } from 'react';
import { useAction } from '@/lib/use-action';
import { useRouter } from 'next/navigation';
import { changePasswordAction } from '@/features/auth/actions';
import { ADMIN_PASSWORD_HINT, ADMIN_PASSWORD_MIN_LENGTH } from '@/features/auth/password';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Alert';

export default function ChangePasswordForm({
  redirectTo,
}: {
  /** Where to send the user after a successful change (the role's landing page, after a forced change). */
  redirectTo?: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [done, setDone] = useState(false);
  const { run, pending, error, setError } = useAction();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if ((fd.get('newPassword') as string) !== (fd.get('confirmPassword') as string)) {
      setError('New passwords do not match.');
      return;
    }
    run(() => changePasswordAction(fd), {
      onDone: () => {
        setDone(true);
        formRef.current?.reset();
        if (redirectTo) router.replace(redirectTo);
      },
      // After a forced change the session cookie has changed, so the destination must be refetched.
      refresh: !!redirectTo,
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4">
      <Field id="cpw-current" name="currentPassword" type="password" label="Current password" required autoComplete="current-password" />
      <Field id="cpw-new" name="newPassword" type="password" label="New password" required minLength={ADMIN_PASSWORD_MIN_LENGTH} autoComplete="new-password" help={ADMIN_PASSWORD_HINT} />
      <Field id="cpw-confirm" name="confirmPassword" type="password" label="Confirm new password" required minLength={ADMIN_PASSWORD_MIN_LENGTH} autoComplete="new-password" />
      <Alert tone="danger">{error}</Alert>
      {done && !redirectTo && <Alert tone="success">Password changed.</Alert>}
      <Button type="submit" disabled={pending}>
        {pending ? 'Changing…' : 'Change password'}
      </Button>
    </form>
  );
}
