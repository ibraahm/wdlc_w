import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { apiGetMfaStatus } from '@/lib/api';
import ChangePasswordForm from '@/components/ChangePasswordForm';
import TwoFactorSettings from '@/components/TwoFactorSettings';

export const dynamic = 'force-dynamic';

// "My account": sign-in security for the signed-in admin. Also the forced
// first-login password change.
export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  const forced = !!session.user.mustChangePassword;
  let mfaEnabled = false;
  if (!forced) {
    try {
      mfaEnabled = (await apiGetMfaStatus(session.accessToken)).enabled;
    } catch {
      mfaEnabled = false;
    }
  }

  return (
    <div className="max-w-xl space-y-5">
      <div>
        <h1 className="admin-page-title">{forced ? 'Set a new password' : 'My account'}</h1>
        <p className="admin-page-sub">
          {forced
            ? 'For your security, you must choose your own password before continuing.'
            : `Signed in as ${session.user.email}.`}
        </p>
      </div>
      {!forced && <TwoFactorSettings enabled={mfaEnabled} />}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 text-sm mb-4">Change password</h2>
        <ChangePasswordForm redirectTo={forced ? '/dashboard' : undefined} compact />
      </div>
    </div>
  );
}
