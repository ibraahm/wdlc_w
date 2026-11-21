import { load, requireSession } from '@/lib/page';
import { PageHeader } from '@/components/page';
import { Card } from '@/components/ui/Card';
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
    <div className="max-w-xl space-y-6">
      <PageHeader
        title={forced ? 'Set a new password' : 'My account'}
        description={forced ? 'For your security, you must choose your own password before continuing.' : `Signed in as ${user.email}.`}
      />
      {!forced && <TwoFactorSettings enabled={!!mfa?.enabled} />}
      <Card title="Change password">
        <ChangePasswordForm redirectTo={forced ? landingPath(user) : undefined} />
      </Card>
    </div>
  );
}
