// Two-factor is mandatory for every admin and enrolled during sign-in, so this
// is a status card only - there is nothing to set up or turn off here.
export default function TwoFactorSettings({ enabled }: { enabled: boolean }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold text-gray-900 text-sm">Two-factor authentication</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Required for all admin accounts. You enter a code from your authenticator app each time you sign in.
            Lost access to your authenticator? Ask an Administrator to reset it.
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${enabled ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
          {enabled ? 'On' : 'Set up at next sign-in'}
        </span>
      </div>
    </div>
  );
}
