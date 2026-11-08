'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { loginAction, mfaLoginAction, enrollSetupAction, enrollConfirmAction, type MfaStage } from '@/lib/actions';
import MathChallengeField from '@/components/MathChallengeField';
import GoogleSignInButton from '@/components/GoogleSignInButton';
import CodeInput from '@/components/CodeInput';

export default function LoginPage() {
  const [stage, setStage] = useState<'creds' | MfaStage>('creds');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function submitCreds(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await loginAction(formData);
      if (result.stage) setStage(result.stage);
      else if (result.error) setError(result.error);
    });
  }

  if (stage !== 'creds') {
    return <SecondFactor stage={stage} onBack={() => { setStage('creds'); setError(''); }} />;
  }

  return (
    <>
      <p className="auth-title">Sign in to Admin</p>

      {error && <div className="auth-error mb-5">{error}</div>}

      <GoogleSignInButton onStepUp={setStage} />

      <form onSubmit={submitCreds} className="auth-form">
        <div className="auth-field">
          <label htmlFor="email" className="auth-label">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="auth-input" placeholder="name@worlddirectlink.com" />
        </div>
        <div className="auth-field">
          <label htmlFor="password" className="auth-label">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className="auth-input" placeholder="••••••••" />
        </div>
        <MathChallengeField context="admin_login" />
        <button type="submit" disabled={isPending} className="auth-submit">
          {isPending ? 'Signing in…' : 'Sign In'}
        </button>
      </form>

      <p className="auth-footer">
        <Link href="/forgot-password" className="auth-link">Forgot password?</Link>
      </p>
    </>
  );
}

// Code entry for enrolled admins, or one-time authenticator setup for admins
// who haven't enrolled yet (2FA is mandatory). No second human check here: the
// server-side ticket from the password step already proves it passed.
function SecondFactor({ stage, onBack }: { stage: MfaStage; onBack: () => void }) {
  const enrolling = stage === 'enroll';
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);

  useEffect(() => {
    if (!enrolling) return;
    enrollSetupAction().then(async (res) => {
      if (res.error || !res.secret || !res.otpauthUrl) { setError(res.error ?? 'Setup failed'); return; }
      const qr = await QRCode.toDataURL(res.otpauthUrl, { margin: 1, width: 176 }).catch(() => '');
      setSetup({ secret: res.secret, qr });
    });
  }, [enrolling]);

  function verify(value = code) {
    if (value.length !== 6 || isPending) return;
    setError('');
    startTransition(async () => {
      const res = await (enrolling ? enrollConfirmAction(value) : mfaLoginAction(value));
      // On success the action redirects; only failures come back.
      if (res?.error) { setError(res.error); setCode(''); }
    });
  }

  return (
    <>
      <p className="auth-title">{enrolling ? 'Set up two-factor authentication' : 'Two-factor verification'}</p>
      <p className="mb-5 text-sm text-gray-500">
        {enrolling
          ? 'Two-factor authentication is required for all admin accounts. Scan this code with an authenticator app (Google Authenticator, Authy, 1Password…), then enter the 6-digit code it shows.'
          : 'Enter the 6-digit code from your authenticator app.'}
      </p>

      {enrolling && (
        <div className="mb-5 flex items-center gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
          {setup?.qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={setup.qr} alt="Authenticator setup QR code" width={120} height={120} className="shrink-0 rounded-lg bg-white" />
          ) : (
            <div className="h-[120px] w-[120px] shrink-0 animate-pulse rounded-lg bg-gray-200" aria-label="Loading QR code" />
          )}
          <div className="min-w-0 text-xs text-gray-500">
            <p className="mb-1">Can&rsquo;t scan? Enter this key:</p>
            <code className="block font-mono text-[13px] leading-relaxed text-gray-800">
              {setup?.secret.match(/.{1,4}/g)?.join(' ') ?? '…'}
            </code>
          </div>
        </div>
      )}

      {error && <div className="auth-error mb-5">{error}</div>}

      <form onSubmit={(e) => { e.preventDefault(); verify(); }} className="auth-form">
        <CodeInput value={code} onChange={setCode} onComplete={verify} disabled={isPending || (enrolling && !setup)} autoFocus />
        <button type="submit" disabled={isPending || code.length !== 6} className="auth-submit">
          {isPending ? 'Verifying…' : enrolling ? 'Turn on & sign in' : 'Verify'}
        </button>
      </form>

      <p className="auth-footer">
        <button type="button" className="auth-link border-0 bg-transparent cursor-pointer" onClick={onBack}>
          Back to sign in
        </button>
      </p>
    </>
  );
}
