'use client';

import { useMemo, useRef, useState } from 'react';
import type { ActionResult } from '@/lib/action';
import { useAction } from '@/lib/use-action';
import { useBulkSelection } from '@/lib/use-bulk-selection';
import type { InboxView, SubmissionRow as Row, WebsiteSubmission } from '@/features/submissions/types';
import { SUBMISSION_STATUS, SUBMISSION_STATUSES as STATUSES } from '@/features/submissions/status';
import { setSubmissionStatusAction, addSubmissionNoteAction, replySubmissionAction, archiveSubmissionAction, unarchiveSubmissionAction, deleteSubmissionAction, bulkArchiveSubmissionsAction, bulkUnarchiveSubmissionsAction, bulkDeleteSubmissionsAction } from '@/features/submissions/actions';
import { useToast, useConfirm } from '@/components/ui/use-feedback';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DescriptionList } from '@/components/ui/DescriptionList';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Input';
import { Alert } from '@/components/ui/Alert';
import { Badge, StatusDot } from '@/components/ui/Status';
import { Tabs } from '@/components/ui/Tabs';
import { Checkbox } from '@/components/ui/Checkbox';
import { cx } from '@/components/ui/cx';
import LinkTabs from '@/components/ui/LinkTabs';
import RowMenu from '@/components/RowMenu';
import { formatDateTime, formatNumericDate } from '@/lib/format';
import { submissionsPath } from '@/lib/paths';

// Service-level targets: how long an open case may sit before it's overdue.
const SLA_HOURS: Record<string, number> = { NEW: 24, IN_PROGRESS: 72 };
function overdue(s: WebsiteSubmission): boolean {
  const limit = SLA_HOURS[s.status || 'NEW'];
  return !!limit && (Date.now() - new Date(s.createdAt).getTime()) / 3600000 >= limit;
}

// Canned reply templates. {name} is replaced with the submitter's first name.
const CANNED: { label: string; body: string }[] = [
  {
    label: 'Acknowledge receipt',
    body: 'Hello {name},\n\nThank you for contacting World Direct Link. We have received your message and a member of our team is reviewing it. We will follow up shortly.\n\nKind regards,\nWorld Direct Link',
  },
  {
    label: 'Request more information',
    body: 'Hello {name},\n\nThank you for reaching out. To help us assist you, could you please provide a few more details?\n\n- \n- \n\nOnce we have this, we will continue with your request.\n\nKind regards,\nWorld Direct Link',
  },
  {
    label: 'Resolved / closing',
    body: 'Hello {name},\n\nWe are glad to let you know your request has been resolved. If there is anything else we can help with, simply reply to this email.\n\nKind regards,\nWorld Direct Link',
  },
];

function fmt(v: unknown): string {
  if (Array.isArray(v)) return v.map(fmt).join(', ');
  if (v === null || v === undefined || v === '') return '-';
  if (typeof v === 'object') return JSON.stringify(v);
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  return String(v);
}
function titleize(k: string) {
  return k.replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\b\w/g, (c) => c.toUpperCase());
}
function submitterEmail(d: Record<string, unknown>): string | null {
  const v = d.email ?? d.emailAddress ?? d.Email;
  return typeof v === 'string' && v.includes('@') ? v : null;
}
function submitterFirstName(d: Record<string, unknown>): string {
  const v = fmt(d.firstName ?? d.name ?? d.fullName);
  return v && v !== '-' ? v.split(' ')[0] : 'there';
}
function heading(d: Record<string, unknown>, fallback: string) {
  const name = fmt(d.name ?? d.fullName ?? [d.firstName, d.lastName].filter(Boolean).join(' '));
  const subj = fmt(d.subject ?? d.reason ?? d.topic);
  return [name !== '-' ? name : null, subj !== '-' ? subj : null].filter(Boolean).join(' - ') || fallback;
}
function ago(s: string) {
  const m = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  if (m < 60) return `${Math.max(m, 1)}m`;
  if (m < 1440) return `${Math.round(m / 60)}h`;
  if (m < 43200) return `${Math.round(m / 1440)}d`;
  return formatNumericDate(s);
}

const VIEWS: { id: InboxView; label: string }[] = [
  { id: 'open', label: 'Open' },
  { id: 'closed', label: 'Closed' },
  { id: 'archived', label: 'Archived' },
];

// A value long enough to need the full width of the details grid.
const isLong = (text: string) => text.length > 60 || text.includes('\n');

/**
 * Website form inbox. `rows` are the submissions for the current view (the
 * page loads archived ones only on the Archived tab); `counts` label the tabs.
 */
export default function SubmissionsInbox({
  view,
  rows,
  counts,
  currentUser,
}: {
  view: InboxView;
  rows: Row[];
  counts: Partial<Record<InboxView, number>>;
  currentUser?: string;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { picked, toggle: togglePick, setAll, clear: clearPicked, runBulk, pending: bulkPending } = useBulkSelection('submission');

  // Likely duplicates: same form + same email (or identical data). The earliest
  // in each group is the original; later ones are flagged for archiving.
  const dupIds = useMemo(() => {
    if (view === 'archived') return new Set<string>();
    const groups = new Map<string, Row[]>();
    for (const r of rows) {
      const d = r.submission.data ?? {};
      const email = submitterEmail(d);
      const key = `${r.form.id}|${email ? email.toLowerCase() : JSON.stringify(d)}`;
      groups.set(key, [...(groups.get(key) ?? []), r]);
    }
    const ids = new Set<string>();
    groups.forEach((g) => {
      [...g].sort((a, b) => +new Date(a.submission.createdAt) - +new Date(b.submission.createdAt))
        .slice(1).forEach((r) => ids.add(r.submission.id));
    });
    return ids;
  }, [rows, view]);

  const list = useMemo(() => [...rows].sort((a, b) =>
    Number(overdue(b.submission)) - Number(overdue(a.submission))
    || +new Date(b.submission.createdAt) - +new Date(a.submission.createdAt),
  ), [rows]);

  const selected = list.find((r) => r.submission.id === selectedId) ?? list[0] ?? null;
  const ids = list.map((r) => r.submission.id);
  const allPicked = ids.length > 0 && ids.every((id) => picked.has(id));

  // On a narrow screen the details sit below the list, so bring them into view.
  const detailRef = useRef<HTMLDivElement>(null);
  function open(id: string) {
    setSelectedId(id);
    if (window.matchMedia('(max-width: 1023px)').matches) {
      requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
      <Card flush className="min-w-0 lg:sticky lg:top-[76px]">
        <LinkTabs
          label="Inbox views"
          className="tabs-fill border-b"
          current={submissionsPath(view)}
          items={VIEWS.map((v) => ({ label: v.label, href: submissionsPath(v.id), count: counts[v.id] }))}
        />

        {(picked.size > 0 || dupIds.size > 0) && (
          <div className="flex flex-wrap items-center gap-1 border-b bg-sunken px-3 py-1.5 text-sm">
            {picked.size > 0 ? (
              <>
                <span className="px-2 font-semibold text-navy">{picked.size} selected</span>
                {view === 'archived' ? (
                  <Button variant="quiet" size="sm" onClick={() => runBulk(bulkUnarchiveSubmissionsAction, 'Restored')} disabled={bulkPending}>Restore</Button>
                ) : (
                  <Button variant="quiet" size="sm" onClick={() => runBulk(bulkArchiveSubmissionsAction, 'Archived')} disabled={bulkPending}>Archive</Button>
                )}
                <Button
                  variant="quiet"
                  size="sm"
                  destructive
                  onClick={() => runBulk(bulkDeleteSubmissionsAction, 'Deleted', { confirmFirst: { title: 'Delete submissions', message: `Permanently delete ${picked.size} submission(s)? This cannot be undone.`, danger: true, confirmLabel: 'Delete' } })}
                  disabled={bulkPending}
                >
                  Delete
                </Button>
                <Button variant="quiet" size="sm" className="ml-auto" onClick={clearPicked}>Clear</Button>
              </>
            ) : (
              <Button
                variant="quiet"
                size="sm"
                onClick={() => runBulk(bulkArchiveSubmissionsAction, 'Archived', { ids: Array.from(dupIds), confirmFirst: { title: 'Archive duplicates', message: `Archive ${dupIds.size} duplicate submission(s)? The earliest of each is kept.`, confirmLabel: 'Archive' } })}
                disabled={bulkPending}
              >
                Archive {dupIds.size} duplicate{dupIds.size === 1 ? '' : 's'}
              </Button>
            )}
            {bulkPending && <span className="px-2 text-muted" role="status">Working…</span>}
          </div>
        )}

        {list.length === 0 ? (
          <p className="empty-note">
            {view === 'open' ? 'All caught up.' : 'Nothing here.'}
          </p>
        ) : (
          <>
            <div className="border-b px-5">
              <Checkbox label="Select all" className="text-sm text-muted" checked={allPicked} onChange={() => (allPicked ? clearPicked() : setAll(ids, true))} />
            </div>
            <ul className="max-h-[60vh] divide-y divide-line overflow-auto lg:max-h-[calc(100svh-230px)]">
              {list.map(({ form, submission }) => {
                const d = submission.data ?? {};
                const active = submission.id === selected?.submission.id;
                const status = SUBMISSION_STATUS[submission.status || 'NEW'];
                return (
                  <li key={submission.id} className={cx('relative flex items-start gap-3 px-5 py-2', active ? 'bg-navy-50' : 'hover:bg-sunken')}>
                    {active && <span className="absolute inset-y-0 left-0 w-[3px] bg-gold" aria-hidden="true" />}
                    <Checkbox label="Select submission" labelHidden checked={picked.has(submission.id)} onChange={() => togglePick(submission.id)} />
                    <button type="button" onClick={() => open(submission.id)} aria-current={active ? 'true' : undefined} className="min-w-0 flex-1 cursor-pointer rounded py-1 text-left">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cx('truncate text-base text-navy', active ? 'font-semibold' : 'font-medium')}>{heading(d, form.name)}</span>
                        <span className="shrink-0 text-xs text-muted">{ago(submission.createdAt)}</span>
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                        {status && <StatusDot tone={status.tone} label={`${status.label}: `} />}
                        <span className="truncate">{form.name}</span>
                        {overdue(submission) && <Badge tone="danger">Overdue</Badge>}
                        {dupIds.has(submission.id) && <Badge tone="warning">Duplicate</Badge>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Card>

      <div ref={detailRef} className="min-w-0 scroll-mt-20">
        {selected ? (
          <Detail
            key={selected.submission.id}
            row={selected}
            archived={view === 'archived'}
            currentUser={currentUser}
          />
        ) : (
          <p className="empty-note">Select a submission.</p>
        )}
      </div>
    </div>
  );
}

function Detail({ row, archived, currentUser }: { row: Row; archived: boolean; currentUser?: string }) {
  const { form, submission } = row;
  const data = submission.data ?? {};
  const email = submitterEmail(data);
  const { run, pending, error } = useAction();
  const toast = useToast();
  const confirmDialog = useConfirm();
  const [tab, setTab] = useState<'reply' | 'note'>('reply');
  const [subject, setSubject] = useState(`Re: ${form.name} - World Direct Link`);
  const [replyBody, setReplyBody] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [assignee, setAssignee] = useState(submission.assignee ?? '');
  const status = submission.status || 'NEW';

  function act(action: () => Promise<ActionResult>, success?: string, after?: () => void) {
    run(action, { onDone: () => { if (success) toast(success, 'success'); after?.(); } });
  }
  const saveAssignee = (name: string) => act(() => setSubmissionStatusAction(submission.id, status, name));
  async function archive() {
    if (await confirmDialog({ title: 'Archive submission', message: 'It moves to the Archived view but is kept on record.', confirmLabel: 'Archive' })) {
      act(() => archiveSubmissionAction(submission.id), 'Submission archived');
    }
  }
  async function remove() {
    if (await confirmDialog({ title: 'Delete submission', message: 'Permanently delete this submission and its case history? This cannot be undone.', danger: true, confirmLabel: 'Delete' })) {
      act(() => deleteSubmissionAction(submission.id), 'Submission deleted');
    }
  }

  const messages = submission.messages ?? [];
  const fields = Object.entries(data).filter(([k]) => !k.startsWith('_'));

  return (
    <Card flush clip={false}>
      <header className="z-10 flex flex-wrap items-start justify-between gap-3 rounded-t-lg border-b bg-white px-5 py-4 lg:sticky lg:top-14">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="break-words text-xl font-semibold">{heading(data, form.name)}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <span>{form.name}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDateTime(submission.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span className="break-all">{email ?? 'no email on file'}</span>
            {overdue(submission) && <Badge tone="danger">Overdue</Badge>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={status}
            disabled={pending}
            onChange={(e) => act(() => setSubmissionStatusAction(submission.id, e.target.value, submission.assignee ?? undefined))}
            className="w-36"
            aria-label="Status"
          >
            {STATUSES.map((st) => <option key={st} value={st}>{SUBMISSION_STATUS[st]?.label}</option>)}
          </Select>
          <RowMenu
            items={[
              archived
                ? { label: 'Restore from archive', onClick: () => act(() => unarchiveSubmissionAction(submission.id), 'Submission restored') }
                : { label: 'Archive', onClick: archive },
              { label: 'Delete permanently', onClick: remove, danger: true },
            ]}
          />
        </div>
      </header>

      <div className="space-y-6 p-5">
        <Field
          label="Assigned to"
          className="max-w-md"
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          onBlur={() => { if (assignee.trim() !== (submission.assignee ?? '')) saveAssignee(assignee.trim()); }}
          placeholder="Unassigned"
          trailing={
            currentUser && submission.assignee !== currentUser && (
              <Button variant="secondary" onClick={() => { setAssignee(currentUser); saveAssignee(currentUser); }} disabled={pending}>
                Assign to me
              </Button>
            )
          }
        />

        <section aria-label="Submitted details" className="border-t pt-5">
          <DescriptionList items={fields.map(([k, v]) => ({ term: titleize(k), value: fmt(v), wide: isLong(fmt(v)) }))} />
        </section>

        {messages.length > 0 && (
          <section className="border-t pt-5">
            <h3 className="card-title mb-3">Case history</h3>
            <ol className="space-y-4">
              {messages.map((m) => (
                <li key={m.id} className={cx('border-l-2 pl-4', m.kind === 'REPLY' ? 'border-success' : 'border-line-strong')}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <span className="font-semibold">
                      {m.kind === 'REPLY' ? `Email reply${m.toEmail ? ` to ${m.toEmail}` : ''}` : 'Internal note'}
                      {m.authorName ? ` · ${m.authorName}` : ''}
                    </span>
                    <span>{formatDateTime(m.createdAt)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-base text-navy">{m.body}</p>
                  {m.emailError && <p className="mt-1 text-sm text-danger-ink">Email failed: {m.emailError}</p>}
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="border-t pt-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b">
            <Tabs
              label="Respond"
              value={tab}
              onChange={setTab}
              items={[{ id: 'reply', label: 'Email reply' }, { id: 'note', label: 'Internal note' }]}
            />
            {tab === 'reply' && (
              <Select
                onChange={(e) => { const c = CANNED[Number(e.target.value)]; if (c) setReplyBody(c.body.replace(/\{name\}/g, submitterFirstName(data))); e.target.selectedIndex = 0; }}
                className="mb-2 w-48"
                defaultValue=""
                aria-label="Insert a template"
              >
                <option value="" disabled>Insert template…</option>
                {CANNED.map((c, i) => <option key={c.label} value={i}>{c.label}</option>)}
              </Select>
            )}
          </div>
          {tab === 'reply' ? (
            email ? (
              <div className="space-y-4">
                <Field label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
                <Field as="textarea" label="Message" labelHidden value={replyBody} onChange={(e) => setReplyBody(e.target.value)} rows={7} placeholder={`Write your reply to ${email}…`} />
                <Button onClick={() => act(() => replySubmissionAction(submission.id, subject, replyBody), 'Reply sent', () => setReplyBody(''))} disabled={pending || !replyBody.trim()}>
                  {pending ? 'Sending…' : 'Send reply'}
                </Button>
              </div>
            ) : (
              <p className="text-muted">No email address on this submission - add an internal note instead.</p>
            )
          ) : (
            <div className="space-y-4">
              <Field as="textarea" label="Internal note" labelHidden value={noteBody} onChange={(e) => setNoteBody(e.target.value)} rows={4} placeholder="Internal note (not emailed)…" />
              <Button onClick={() => act(() => addSubmissionNoteAction(submission.id, noteBody), 'Note added', () => setNoteBody(''))} disabled={pending || !noteBody.trim()}>
                {pending ? 'Saving…' : 'Add note'}
              </Button>
            </div>
          )}
          <Alert tone="danger" className="mt-4">{error}</Alert>
        </section>
      </div>
    </Card>
  );
}
