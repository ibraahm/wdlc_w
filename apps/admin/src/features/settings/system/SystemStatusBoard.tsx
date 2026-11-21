'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { SystemStatus, SystemStatusItem } from '@/features/settings/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge, StatusDot, type Tone } from '@/components/ui/Status';
import { cx } from '@/components/ui/cx';

const TONE: Record<SystemStatusItem['state'], Tone> = { ok: 'success', warn: 'warning', off: 'neutral', info: 'info' };
const VALUE_CLS: Record<SystemStatusItem['state'], string> = {
  ok: 'text-success-ink',
  warn: 'text-warning-ink',
  off: 'text-muted',
  info: 'text-navy',
};

export default function SystemStatusBoard({ status }: { status: SystemStatus }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Card
      title="System & integrations"
      description={
        <>
          Live configuration health for the backend, website and admin. Secret values are never shown —
          only whether each is configured. Edit secrets in the server <code>.env</code> (never here).
        </>
      }
      actions={
        <>
          <Badge>{status.environment}</Badge>
          <Button variant="secondary" size="sm" onClick={() => startTransition(() => router.refresh())} disabled={isPending}>
            {isPending ? 'Checking…' : 'Re-check'}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        {status.groups.map((group) => (
          <div key={group.title} className="rounded border bg-sunken p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{group.title}</h3>
            <ul className="space-y-2.5">
              {group.items.map((it) => (
                <li key={it.label} className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className="flex shrink-0 items-center gap-2">
                    <StatusDot tone={TONE[it.state]} />
                    {it.label}
                  </span>
                  <span className="ml-auto min-w-0 text-right [overflow-wrap:anywhere]">
                    <span className={cx('font-medium', VALUE_CLS[it.state])}>{it.value}</span>
                    {it.hint && <span className="block text-xs text-muted">{it.hint}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className="mt-4 text-sm text-muted">
        Note: backend env vars take effect after a service restart; the public apps&rsquo;
        <code> NEXT_PUBLIC_*</code> values are compiled at build time, so changing them needs a rebuild.
        Live toggles (Send Money, brand features) are on the Website tab.
      </p>
    </Card>
  );
}
