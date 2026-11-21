'use client';

import { useAction } from '@/lib/use-action';
import { Fragment, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AuditLogEntry } from '@/features/audit/types';
import { AUDIT_FILTER_KEYS, NO_AUDIT_FILTERS, type AuditFilters } from '@/features/audit/query';
import { exportAuditCsvAction } from '@/features/audit/actions';
import { auditActor as actorOf } from '@/features/audit/labels';
import { downloadText } from '@/lib/download';
import { formatShortDateTime, todayIso } from '@/lib/format';
import { PageHeader, type PageHead } from '@/components/page';
import { Button } from '@/components/ui/Button';
import { Card, Toolbar } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { ErrorText } from '@/components/ui/ErrorText';
import { Badge, type Tone } from '@/components/ui/Status';
import { FROM_MD, Table } from '@/components/ui/Table';
import { cx } from '@/components/ui/cx';
import { auditPath, paths } from '@/lib/paths';

const ENTITIES = ['', 'Page', 'SiteSetting', 'NavItem', 'NetworkCountry', 'Partner', 'NewsPost', 'AgentApplication', 'AgentDDFile', 'AgentDocument', 'DDSignatureDoc', 'FormSubmission', 'Course', 'AdminUser', 'AgentUser'];

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

type DiffRow = { key: string; before: unknown; after: unknown; state: 'added' | 'removed' | 'changed' | 'same' };

function diffFields(before: unknown, after: unknown): DiffRow[] {
  const a = isPlainObject(before) ? before : {};
  const b = isPlainObject(after) ? after : {};
  const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)])).sort();
  return keys.map((key) => {
    const inA = key in a;
    const inB = key in b;
    const bv = a[key];
    const av = b[key];
    let state: DiffRow['state'];
    if (inA && !inB) state = 'removed';
    else if (!inA && inB) state = 'added';
    else state = JSON.stringify(bv) === JSON.stringify(av) ? 'same' : 'changed';
    return { key, before: bv, after: av, state };
  });
}

function valueText(v: unknown): string {
  if (v === undefined) return '—';
  if (v === null) return 'null';
  if (typeof v === 'string') return v;
  return JSON.stringify(v, null, 2);
}

const PRE = 'overflow-auto whitespace-pre-wrap break-words rounded border p-2 font-mono text-xs';

function ValueCell({ v, tone }: { v: unknown; tone: 'before' | 'after' }) {
  const cls =
    v === undefined
      ? 'bg-sunken italic text-muted'
      : tone === 'before'
        ? 'border-danger/20 bg-danger-50 text-danger-ink'
        : 'border-success/20 bg-success-50 text-success-ink';
  return <pre className={cx(PRE, 'max-h-56', cls)}>{valueText(v)}</pre>;
}

const STATE_TONE: Record<DiffRow['state'], Tone> = { added: 'success', removed: 'danger', changed: 'warning', same: 'neutral' };

function AuditDetail({ entry }: { entry: AuditLogEntry }) {
  const [raw, setRaw] = useState(false);
  const [showUnchanged, setShowUnchanged] = useState(false);
  const canDiff = isPlainObject(entry.before) || isPlainObject(entry.after);
  const rows = canDiff ? diffFields(entry.before, entry.after) : [];
  const changed = rows.filter((r) => r.state !== 'same');
  const visible = showUnchanged ? rows : changed;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {canDiff && (
          <Button variant="secondary" size="sm" onClick={() => setRaw((r) => !r)}>
            {raw ? 'Field diff' : 'Raw JSON'}
          </Button>
        )}
        {canDiff && !raw && rows.length !== changed.length && (
          <Button variant="secondary" size="sm" onClick={() => setShowUnchanged((s) => !s)}>
            {showUnchanged ? 'Only changed' : `Show all fields (${rows.length})`}
          </Button>
        )}
        {canDiff && !raw && (
          <span className="text-sm text-muted">{changed.length} field{changed.length === 1 ? '' : 's'} changed</span>
        )}
      </div>

      {canDiff && !raw ? (
        visible.length === 0 ? (
          <p className="text-sm text-muted">No field-level changes recorded.</p>
        ) : (
          <div className="space-y-2">
            {visible.map((r) => (
              <div key={r.key} className="rounded border bg-white p-3">
                <div className="mb-2 flex items-center gap-2">
                  <code className="font-mono text-xs font-semibold text-navy">{r.key}</code>
                  <Badge tone={STATE_TONE[r.state]}>{r.state}</Badge>
                </div>
                {r.state === 'added' ? (
                  <ValueCell v={r.after} tone="after" />
                ) : r.state === 'removed' ? (
                  <ValueCell v={r.before} tone="before" />
                ) : r.state === 'same' ? (
                  <ValueCell v={r.after} tone="after" />
                ) : (
                  <div className="grid gap-2 md:grid-cols-2">
                    <ValueCell v={r.before} tone="before" />
                    <ValueCell v={r.after} tone="after" />
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {entry.before != null && (
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Before</p>
              <pre className={cx(PRE, 'max-h-72 bg-white text-navy')}>{JSON.stringify(entry.before, null, 2)}</pre>
            </div>
          )}
          {entry.after != null && (
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">After</p>
              <pre className={cx(PRE, 'max-h-72 bg-white text-navy')}>{JSON.stringify(entry.after, null, 2)}</pre>
            </div>
          )}
        </div>
      )}
      {entry.ip && <p className="mt-2 text-xs text-muted">IP {entry.ip}</p>}
    </div>
  );
}

export default function AuditLogViewer({
  items,
  total,
  page,
  pageSize,
  filters,
  head,
}: {
  items: AuditLogEntry[];
  total: number;
  page: number;
  pageSize: number;
  filters: AuditFilters;
  head: PageHead;
}) {
  const router = useRouter();
  const [f, setF] = useState<AuditFilters>(filters);
  const [openId, setOpenId] = useState<string | null>(null);
  const { run, pending: exporting, error } = useAction();

  function go(params: Partial<AuditFilters & { page: number }>) {
    const merged = { ...f, page: 0, ...params };
    const qs = new URLSearchParams();
    AUDIT_FILTER_KEYS.forEach((k) => {
      const v = merged[k];
      if (v) qs.set(k, v);
    });
    if (merged.page) qs.set('page', String(merged.page));
    router.push(auditPath(qs));
  }

  function exportCsv() {
    run(() => exportAuditCsvAction(f), {
      onDone: (csv) => downloadText(csv, `audit-log-${todayIso()}.csv`),
      refresh: false,
    });
  }

  const from = page * pageSize + 1;
  const to = Math.min(total, (page + 1) * pageSize);
  const hasActive = AUDIT_FILTER_KEYS.some((k) => f[k]);

  return (
    <div className="space-y-6">
      <PageHeader
        {...head}
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={exporting}>
            {exporting ? 'Exporting…' : 'Export CSV'}
          </Button>
        }
      />

      <Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Action" value={f.action} onChange={(e) => setF({ ...f, action: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && go({})} placeholder="Action contains…" />
          <Field as="select" label="Entity" value={f.entity} onChange={(e) => setF({ ...f, entity: e.target.value })}>
            {ENTITIES.map((en) => <option key={en} value={en}>{en || 'All entities'}</option>)}
          </Field>
          <Field as="select" label="Actor" value={f.actorType} onChange={(e) => setF({ ...f, actorType: e.target.value })}>
            <option value="">Any actor</option>
            <option value="admin">Admin</option>
            <option value="agent">Agent</option>
          </Field>
          <Field label="From" type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
          <Field label="To" type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
        </div>
        <Toolbar className="mt-4 items-center">
          <Button onClick={() => go({})}>Apply filters</Button>
          {hasActive && (
            <Button variant="quiet" onClick={() => { setF(NO_AUDIT_FILTERS); router.push(paths.audit); }}>Clear</Button>
          )}
          <span className="ml-auto text-sm text-muted" role="status">{total.toLocaleString()} event{total === 1 ? '' : 's'}</span>
        </Toolbar>
        <ErrorText className="mt-3">{error}</ErrorText>
      </Card>

      <Card flush>
        <Table
          stack
          caption="Audit events"
          className="sm:min-w-[560px]"
          columns={[{ label: 'Time' }, { label: 'Actor' }, { label: 'Action' }, { label: 'Entity', className: FROM_MD }, { label: 'Details', className: 'text-right', labelHidden: true }]}
        >
          {items.length === 0 ? (
            <tr><td colSpan={5} className="empty-note">No audit events match these filters.</td></tr>
          ) : items.map((e) => {
            const open = openId === e.id;
            const hasDetail = e.before != null || e.after != null;
            return (
              <Fragment key={e.id}>
                <tr>
                  <td className="text-muted whitespace-nowrap">{formatShortDateTime(e.createdAt)}</td>
                  <td>
                    {actorOf(e)}
                    {e.actorType && <Badge className="ml-2">{e.actorType}</Badge>}
                  </td>
                  <td><code>{e.action}</code></td>
                  <td className={`${FROM_MD} text-muted`}>{e.entity ?? '—'}{e.entityId ? ` · ${e.entityId.slice(-8)}` : ''}</td>
                  <td className="text-right">
                    {hasDetail && (
                      <Button variant="quiet" size="sm" aria-expanded={open} onClick={() => setOpenId(open ? null : e.id)}>
                        {open ? 'Hide' : 'Details'}
                      </Button>
                    )}
                  </td>
                </tr>
                {open && hasDetail && (
                  <tr className="row-panel">
                    <td colSpan={5}>
                      <AuditDetail entry={e} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </Table>
      </Card>

      {total > pageSize && (
        <nav className="flex items-center justify-between gap-3" aria-label="Pages">
          <span className="text-sm text-muted">{from.toLocaleString()}–{to.toLocaleString()} of {total.toLocaleString()}</span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => go({ page: page - 1 })}>Previous</Button>
            <Button variant="secondary" size="sm" disabled={to >= total} onClick={() => go({ page: page + 1 })}>Next</Button>
          </div>
        </nav>
      )}
    </div>
  );
}
