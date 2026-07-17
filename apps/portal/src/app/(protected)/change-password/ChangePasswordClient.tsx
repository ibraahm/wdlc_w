'use client';

import { useEffect, useState } from 'react';
import { useFormState } from 'react-dom';
import { useRouter } from 'next/navigation';
import { changePasswordAction } from '@/lib/actions';
import PasswordField from '@/components/PasswordField';

export default function ChangePasswordClient() {
  const router = useRouter();
  const [state, action] = useFormState(changePasswordAction, null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmError, setConfirmError] = useState('');

  // On success the action has already rotated the session cookies (clearing the
  // forced-change flag), so we can move on to the portal.
  useEffect(() => {
    if (state?.ok) { router.replace('/dashboard'); router.refresh(); }
  }, [state, router]);

  function handleSubmit(e: React.FormEvent) {
    setConfirmError('');
    if (newPassword !== confirmPassword) {
      e.preventDefault();
      setConfirmError('The new passwords do not match.');
    }
  }

  return (
    <div className="portal-content" style={{ maxWidth: 540 }}>
      <h1 className="dash-title">Set your password</h1>
      <p style={{ fontSize: '1rem', color: 'var(--charcoal)', lineHeight: 1.6, margin: '0 0 20px' }}>
        For your security, please choose your own password before continuing. Enter the temporary
        password you were given, then pick a new one.
      </p>
      <div className="dash-card">
        {state?.error && <div className="auth-error" style={{ marginBottom: 16 }}>{state.error}</div>}
        <form action={action} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <PasswordField
            id="currentPassword"
            name="currentPassword"
            label="Temporary password"
            autoComplete="current-password"
            required
            placeholder="The password you were given"
          />
          <PasswordField
            id="newPassword"
            name="newPassword"
            label="New password"
            autoComplete="new-password"
            required
            minLength={10}
            placeholder="At least 10 characters"
            value={newPassword}
            onChange={setNewPassword}
            showRequirements
          />
          <div>
            <PasswordField
              id="confirmNewPassword"
              name="confirmNewPassword"
              label="Confirm new password"
              autoComplete="new-password"
              required
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={setConfirmPassword}
            />
            {confirmError && <span style={{ fontSize: '0.8rem', color: '#7f1d1d', marginTop: 4, display: 'block' }}>{confirmError}</span>}
          </div>
          <button type="submit" className="auth-submit" style={{ width: 'auto', padding: '14px 28px' }}>Save new password</button>
        </form>
      </div>
    </div>
  );
}
