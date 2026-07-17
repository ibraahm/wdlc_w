'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { useState } from 'react';
import { changePasswordAction } from '@/lib/actions';
import type { Agent } from '@/lib/api';
import PasswordField from '@/components/PasswordField';

function StatusBadge({ status }: { status: string }) {
  const cls = status === 'ACTIVE' ? 'status-active' : status === 'PENDING' ? 'status-pending' : 'status-suspended';
  return <span className={cls}>{status}</span>;
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="auth-submit" style={{ width: 'auto', padding: '12px 28px' }}>
      {pending ? 'Updating…' : 'Update Password'}
    </button>
  );
}

function ChangePasswordForm() {
  const [state, action] = useFormState(changePasswordAction, null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmError, setConfirmError] = useState('');

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (newPassword !== confirmPassword) {
      e.preventDefault();
      setConfirmError('Passwords do not match.');
    } else {
      setConfirmError('');
    }
  }

  return (
    <div className="dash-card">
      <p className="dash-card-title">Change Password</p>
      {state?.error && <div className="auth-error" style={{ marginBottom: '20px' }}>{state.error}</div>}
      {state?.ok && <div className="auth-success" style={{ marginBottom: '20px' }}>Password updated successfully.</div>}
      <form action={action} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '380px' }}>
        <PasswordField
          id="currentPassword"
          name="currentPassword"
          label="Current password"
          autoComplete="current-password"
          required
          placeholder="••••••••••"
        />
        <PasswordField
          id="newPassword"
          name="newPassword"
          label="New password"
          autoComplete="new-password"
          required
          minLength={10}
          placeholder="Min 10 characters"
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
            placeholder="••••••••••"
            value={confirmPassword}
            onChange={setConfirmPassword}
          />
          {confirmError && <span style={{ fontSize: '0.72rem', color: '#7f1d1d', marginTop: '4px', display: 'block' }}>{confirmError}</span>}
        </div>
        <div><SubmitButton /></div>
      </form>
    </div>
  );
}

export default function SettingsClient({ agent }: { agent: Agent }) {
  return (
    <div className="portal-content">
      <div className="dash-eyebrow">Account Settings</div>
      <h1 className="dash-title">Your account</h1>

      <div className="dash-card">
        <p className="dash-card-title">Account Information</p>
        <div className="dash-row">
          <span className="dash-row-label">Name</span>
          <span className="dash-row-value">{agent.firstName} {agent.lastName}</span>
        </div>
        <div className="dash-row">
          <span className="dash-row-label">Email</span>
          <span className="dash-row-value">{agent.email}</span>
        </div>
        {agent.phone && (
          <div className="dash-row">
            <span className="dash-row-label">Phone</span>
            <span className="dash-row-value">{agent.phone}</span>
          </div>
        )}
        <div className="dash-row">
          <span className="dash-row-label">Account status</span>
          <StatusBadge status={agent.status} />
        </div>
        <div className="dash-row">
          <span className="dash-row-label">Email verified</span>
          <span className="dash-row-value" style={{ color: agent.emailVerified ? '#166534' : '#92400e' }}>
            {agent.emailVerified ? '✓ Verified' : '⚠ Not verified'}
          </span>
        </div>
      </div>

      <ChangePasswordForm />
    </div>
  );
}
