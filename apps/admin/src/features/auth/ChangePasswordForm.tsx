'use client';

import { useRef, useState } from 'react';
import { useAction } from '@/lib/use-action';
import { useRouter } from 'next/navigation';
import { changePasswordAction } from '@/features/auth/actions';
import { ADMIN_PASSWORD_HINT, ADMIN_PASSWORD_MIN_LENGTH } from '@/features/auth/password';
import { inputCls } from '@/components/ui-admin';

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
    <form ref={formRef} onSubmit={onSubmit} className="space-y-3 max-w-md">
      <div>
        <label htmlFor="cpw-current" className="block text-xs font-medium text-gray-700 mb-1">Current password</label>
        <input id="cpw-current" name="currentPassword" type="password" required autoComplete="current-password" className={inputCls} />
      </div>
      <div>
        <label htmlFor="cpw-new" className="block text-xs font-medium text-gray-700 mb-1">New password</label>
        <input id="cpw-new" name="newPassword" type="password" required minLength={ADMIN_PASSWORD_MIN_LENGTH} autoComplete="new-password" className={inputCls} />
        <p className="text-[11px] text-gray-500 mt-1">{ADMIN_PASSWORD_HINT}</p>
      </div>
      <div>
        <label htmlFor="cpw-confirm" className="block text-xs font-medium text-gray-700 mb-1">Confirm new password</label>
        <input id="cpw-confirm" name="confirmPassword" type="password" required minLength={ADMIN_PASSWORD_MIN_LENGTH} autoComplete="new-password" className={inputCls} />
      </div>
      {error && <p role="alert" className="text-red-500 text-xs">{error}</p>}
      {done && !redirectTo && <p aria-live="polite" className="text-green-600 text-xs">Password changed.</p>}
      <button
        type="submit"
        disabled={pending}
        className="px-4 py-2 bg-primary text-white text-xs font-medium rounded-lg hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? 'Changing…' : 'Change password'}
      </button>
    </form>
  );
}
