import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Status';

// Two-factor is mandatory for every admin and enrolled during sign-in, so this
// is a status card only - there is nothing to set up or turn off here.
export default function TwoFactorSettings({ enabled }: { enabled: boolean }) {
  return (
    <Card
      title="Two-factor authentication"
      actions={<Badge tone={enabled ? 'success' : 'warning'}>{enabled ? 'On' : 'Set up at next sign-in'}</Badge>}
    >
      <p className="text-muted">
        Required for all admin accounts. You enter a code from your authenticator app each time you sign in.
        Lost access to your authenticator? Ask an Administrator to reset it.
      </p>
    </Card>
  );
}
