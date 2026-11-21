'use client';

import { useEffect, useState } from 'react';
import { useAction } from '@/lib/use-action';
import { loginAction, mfaLoginAction, enrollSetupAction, enrollConfirmAction } from '@/features/auth/actions';
import type { MfaStage } from '@/features/auth/types';
import MathChallengeField from '@/features/auth/MathChallengeField';
import CodeInput from '@/features/auth/CodeInput';
import { paths } from '@/lib/paths';
import { AUTH_FORM, AuthFooterLink, AuthHeading } from '@/components/auth';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Skeleton } from '@/components/ui/Skeleton';
import { Alert } from '@/components/ui/Alert';

export default function LoginPage() {
  const [stage, setStage] = useState<'creds' | MfaStage>('creds');
  const { run, pending: isPending, error, setError } = useAction();

  function submitCreds(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    run(() => loginAction(formData), { onDone: setStage, refresh: false });
  }

  if (stage !== 'creds') {
    return <SecondFactor stage={stage} onBack={() => { setStage('creds'); setError(''); }} />;
  }

  return (
    <>
      <AuthHeading title="Sign in to Admin" />

      <Alert tone="danger" className="mb-5">{error}</Alert>

      <form onSubmit={submitCreds} className={AUTH_FORM}>
        <Field id="email" name="email" type="email" label="Email address" autoComplete="email" required placeholder="name@worlddirectlink.com" />
        <Field id="password" name="password" type="password" label="Password" autoComplete="current-password" required />
        <MathChallengeField context="admin_login" />
        <Button type="submit" block disabled={isPending}>
          {isPending ? 'Signing in…' : 'Sign In'}
        </Button>
      </form>

      <AuthFooterLink href={paths.forgotPassword}>Forgot password?</AuthFooterLink>
    </>
  );
}

// Code entry for enrolled admins, or one-time authenticator setup for admins
// who haven't enrolled yet (2FA is mandatory). No second human check here: the
// server-side ticket from the password step already proves it passed.
function SecondFactor({ stage, onBack }: { stage: MfaStage; onBack: () => void }) {
  const enrolling = stage === 'enroll';
  const [code, setCode] = useState('');
  const { run, pending: isPending, error, setError } = useAction();
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);

  useEffect(() => {
    if (!enrolling) return;
    enrollSetupAction().then(async (res) => {
      if (!res.ok) { setError(res.error); return; }
      // Only a first sign-in draws a QR code, so the library is fetched then.
      const qr = await import('qrcode').then((m) => m.toDataURL(res.data.otpauthUrl, { margin: 1, width: 176 })).catch(() => '');
      setSetup({ secret: res.data.secret, qr });
    });
  }, [enrolling, setError]);

  function verify(value = code) {
    if (value.length !== 6 || isPending) return;
    // On success the action redirects; only failures come back.
    run(() => (enrolling ? enrollConfirmAction(value) : mfaLoginAction(value)), {
      onError: (message) => { setError(message); setCode(''); },
      refresh: false,
    });
  }

  return (
    <>
      <AuthHeading title={enrolling ? 'Set up two-factor authentication' : 'Two-factor verification'}>
        {enrolling
          ? 'Two-factor authentication is required for all admin accounts. Scan this code with an authenticator app (Google Authenticator, Authy, 1Password…), then enter the 6-digit code it shows.'
          : 'Enter the 6-digit code from your authenticator app.'}
      </AuthHeading>

      {enrolling && (
        <div className="mb-5 flex items-center gap-4 rounded border bg-sunken p-4">
          {setup?.qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={setup.qr} alt="Authenticator setup QR code" width={120} height={120} className="shrink-0 rounded bg-white" />
          ) : (
            <div role="img" aria-label="Loading QR code"><Skeleton className="h-[120px] w-[120px] shrink-0" /></div>
          )}
          <div className="min-w-0 text-sm text-muted">
            <p className="mb-1">Can&rsquo;t scan? Enter this key:</p>
            <code className="block break-words font-mono text-sm text-navy">
              {setup?.secret.match(/.{1,4}/g)?.join(' ') ?? '…'}
            </code>
          </div>
        </div>
      )}

      <Alert tone="danger" className="mb-5">{error}</Alert>

      <form onSubmit={(e) => { e.preventDefault(); verify(); }} className={AUTH_FORM}>
        <CodeInput value={code} onChange={setCode} onComplete={verify} disabled={isPending || (enrolling && !setup)} autoFocus />
        <Button type="submit" block disabled={isPending || code.length !== 6}>
          {isPending ? 'Verifying…' : enrolling ? 'Turn on & sign in' : 'Verify'}
        </Button>
      </form>

      <AuthFooterLink onClick={onBack}>Back to sign in</AuthFooterLink>
    </>
  );
}
