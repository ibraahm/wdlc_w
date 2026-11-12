import type { ReactNode } from 'react';
import { roleLabel } from '@/lib/permissions';

export function PageHeader({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div>
      <h1 className="admin-page-title">{title}</h1>
      {children && <p className="admin-page-sub">{children}</p>}
    </div>
  );
}

export function ErrorBox({ children, className = '' }: { children: ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <div role="alert" className={`rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 ${className}`.trim()}>
      {children}
    </div>
  );
}

/** Shown in place of a page the signed-in role may not open. */
export function AccessDenied({ user }: { user: { role: string } }) {
  return (
    <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
      <div className="text-red-500 text-4xl mb-4">⊘</div>
      <h2 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h2>
      <p className="text-gray-500 text-sm">Your role ({roleLabel(user.role)}) does not have access to this page.</p>
    </div>
  );
}

/** Wraps a form the role may read but not change: every control inside is disabled. */
export function ReadOnlyUnless({ canEdit, children, className }: { canEdit: boolean; children: ReactNode; className?: string }) {
  if (canEdit) return <>{children}</>;
  return (
    <>
      <p className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
        Your role can view these settings but not change them.
      </p>
      <fieldset disabled className={className}>{children}</fieldset>
    </>
  );
}

const STAT_TONES = {
  plain: 'border-gray-200 bg-white text-gray-900',
  red: 'border-red-200 bg-red-50 text-red-700',
  yellow: 'border-yellow-200 bg-yellow-50 text-yellow-700',
  green: 'border-green-200 bg-green-50 text-green-800',
  blue: 'border-blue-200 bg-blue-50 text-blue-700',
};

/** One headline number with its caption. */
export function StatCard({ label, value, tone = 'plain' }: { label: string; value: ReactNode; tone?: keyof typeof STAT_TONES }) {
  return (
    <div className={`rounded-lg border px-4 py-3 shadow-sm ${STAT_TONES[tone]}`}>
      <div className="text-2xl font-bold">{value}</div>
      <div className="mt-1 text-xs font-medium opacity-75">{label}</div>
    </div>
  );
}
