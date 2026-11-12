import { load, requireSession } from '@/lib/page';
import { PageHeader } from '@/components/page';
import { apiGetMfaStatus } from '@/features/auth/api';
import ChangePasswordForm from '@/features/auth/ChangePasswordForm';
import TwoFactorSettings from '@/features/auth/TwoFactorSettings';
import { landingPath } from '@/lib/routes';

// "My account": sign-in security for the signed-in admin. Also the forced
// first-login password change.
export default async function AccountPage() {
  const { user } = await requireSession();
  const forced = !!user.mustChangePassword;
  const mfa = forced ? null : (await load(apiGetMfaStatus)).data;

  return (
    <div className="max-w-xl space-y-5">
      <PageHeader title={forced ? 'Set a new password' : 'My account'}>
        {forced
          ? 'For your security, you must choose your own password before continuing.'
          : `Signed in as ${user.email}.`}
      </PageHeader>
      {!forced && <TwoFactorSettings enabled={!!mfa?.enabled} />}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 text-sm mb-4">Change password</h2>
        <ChangePasswordForm redirectTo={forced ? landingPath(user) : undefined} />
      </div>
    </div>
  );
}
