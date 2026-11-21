import { roleLabel } from '@/lib/permissions';

/** Shown in place of a page the signed-in role may not open. */
export default function AccessDenied({ user }: { user: { role: string } }) {
  return (
    <div className="empty mx-auto max-w-md">
      <h1 className="card-title">Access Denied</h1>
      <p className="mt-2 text-muted">Your role ({roleLabel(user.role)}) does not have access to this page.</p>
    </div>
  );
}
