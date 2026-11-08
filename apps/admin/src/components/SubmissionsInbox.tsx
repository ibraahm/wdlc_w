'use client';

import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { WebsiteSubmission } from '@/lib/api';
import {
  setSubmissionStatusAction,
  addSubmissionNoteAction,
  replySubmissionAction,
  archiveSubmissionAction,
  unarchiveSubmissionAction,
  deleteSubmissionAction,
  bulkArchiveSubmissionsAction,
  bulkUnarchiveSubmissionsAction,
  bulkDeleteSubmissionsAction,
} from '@/lib/actions';
import { useToast, useConfirm } from '@/components/ui/Feedback';
import { Button } from '@/components/ui-admin';
import RowMenu from '@/components/RowMenu';

export type Row = { form: { id: string; name: string }; submission: WebsiteSubmission };
export type InboxView = 'open' | 'closed' | 'archived';

const STATUSES = ['NEW', 'IN_PROGRESS', 'RESPONDED', 'CLOSED'] as const;
const STATUS_LABEL: Record<string, string> = { NEW: 'New', IN_PROGRESS: 'In progress', RESPONDED: 'Responded', CLOSED: 'Closed' };
const STATUS_DOT: Record<string, string> = {
  NEW: 'bg-blue-500',
  IN_PROGRESS: 'bg-amber-500',
  RESPONDED: 'bg-green-600',
  CLOSED: 'bg-gray-400',
};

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
  const name = fmt(d.name ?? d.fullName ?? d.firstName);
  const subj = fmt(d.subject ?? d.reason ?? d.topic);
  return [name !== '-' ? name : null, subj !== '-' ? subj : null].filter(Boolean).join(' - ') || fallback;
}
function when(s: string) { return new Date(s).toLocaleString(); }
function ago(s: string) {
  const m = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  if (m < 60) return `${Math.max(m, 1)}m`;
  if (m < 1440) return `${Math.round(m / 60)}h`;
  if (m < 43200) return `${Math.round(m / 1440)}d`;
  return new Date(s).toLocaleDateString();
}

const TABS: { view: InboxView; label: string; href: string }[] = [
  { view: 'open', label: 'Open', href: '/submissions' },
  { view: 'closed', label: 'Closed', href: '/submissions?view=closed' },
  { view: 'archived', label: 'Archived', href: '/submissions?view=archived' },
];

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
  const router = useRouter();
  const toast = useToast();
  const confirmDialog = useConfirm();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [bulkPending, startBulk] = useTransition();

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

  // Overdue first, then newest.
  const list = useMemo(() => [...rows].sort((a, b) =>
    Number(overdue(b.submission)) - Number(overdue(a.submission))
    || +new Date(b.submission.createdAt) - +new Date(a.submission.createdAt),
  ), [rows]);

  const selected = list.find((r) => r.submission.id === selectedId) ?? list[0] ?? null;
  const ids = list.map((r) => r.submission.id);
  const allPicked = ids.length > 0 && ids.every((id) => picked.has(id));

  function togglePick(id: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }
  async function runBulk(
    action: (ids: string[]) => Promise<{ ok: boolean; error?: string }>,
    targets: string[],
    verb: string,
    confirmOpts?: { title?: string; message: string; confirmLabel?: string; danger?: boolean },
  ) {
    if (targets.length === 0) return;
    if (confirmOpts && !(await confirmDialog(confirmOpts))) return;
    startBulk(async () => {
      const res = await action(targets);
      if (!res.ok) toast(res.error ?? 'Some items could not be updated', 'error');
      else toast(`${verb} ${targets.length} submission${targets.length === 1 ? '' : 's'}`, 'success');
      setPicked(new Set());
      router.refresh();
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <div className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white">
        {/* Tabs */}
        <nav className="flex border-b border-gray-200" aria-label="Inbox views">
          {TABS.map((t) => (
            <Link
              key={t.view}
              href={t.href}
              aria-current={view === t.view ? 'page' : undefined}
              className={`flex-1 border-b-2 px-3 py-2.5 text-center text-sm font-semibold ${view === t.view ? 'border-gold text-navy' : 'border-transparent text-gray-500 hover:text-navy'}`}
            >
              {t.label}{counts[t.view] !== undefined ? ` (${counts[t.view]})` : ''}
            </Link>
          ))}
        </nav>

        {/* Selection bar - only when something is ticked, or duplicates exist */}
        {(picked.size > 0 || dupIds.size > 0) && (
          <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 bg-gray-50 px-3 py-2 text-xs">
            {picked.size > 0 ? (
              <>
                <span className="font-semibold text-navy">{picked.size} selected</span>
                {view === 'archived' ? (
                  <button onClick={() => runBulk(bulkUnarchiveSubmissionsAction, Array.from(picked), 'Restored')} disabled={bulkPending} className="font-semibold text-navy hover:underline">Restore</button>
                ) : (
                  <button onClick={() => runBulk(bulkArchiveSubmissionsAction, Array.from(picked), 'Archived')} disabled={bulkPending} className="font-semibold text-navy hover:underline">Archive</button>
                )}
                <button
                  onClick={() => runBulk(bulkDeleteSubmissionsAction, Array.from(picked), 'Deleted', { title: 'Delete submissions', message: `Permanently delete ${picked.size} submission(s)? This cannot be undone.`, danger: true, confirmLabel: 'Delete' })}
                  disabled={bulkPending}
                  className="font-semibold text-red-700 hover:underline"
                >
                  Delete
                </button>
                <button onClick={() => setPicked(new Set())} className="ml-auto text-gray-500 hover:underline">Clear</button>
              </>
            ) : (
              <button
                onClick={() => runBulk(bulkArchiveSubmissionsAction, Array.from(dupIds), 'Archived', { title: 'Archive duplicates', message: `Archive ${dupIds.size} duplicate submission(s)? The earliest of each is kept.`, confirmLabel: 'Archive' })}
                disabled={bulkPending}
                className="font-semibold text-amber-800 hover:underline"
              >
                Archive {dupIds.size} duplicate{dupIds.size === 1 ? '' : 's'}
              </button>
            )}
            {bulkPending && <span className="text-gray-400">Working…</span>}
          </div>
        )}

        {list.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-gray-400">
            {view === 'open' ? 'All caught up.' : 'Nothing here.'}
          </p>
        ) : (
          <>
            <label className="flex items-center gap-2 border-b border-gray-100 px-3 py-1.5 text-xs text-gray-500">
              <input type="checkbox" checked={allPicked} onChange={() => setPicked(allPicked ? new Set() : new Set(ids))} className="h-3.5 w-3.5" />
              Select all
            </label>
            <ul className="max-h-[70vh] divide-y divide-gray-100 overflow-auto">
              {list.map(({ form, submission }) => {
                const d = submission.data ?? {};
                const active = submission.id === selected?.submission.id;
                return (
                  <li key={submission.id} className={`flex items-start gap-2 px-3 py-2.5 ${active ? 'bg-navy/5' : 'hover:bg-gray-50'}`}>
                    <input
                      type="checkbox"
                      checked={picked.has(submission.id)}
                      onChange={() => togglePick(submission.id)}
                      className="mt-1 h-3.5 w-3.5 shrink-0"
                      aria-label="Select submission"
                    />
                    <button onClick={() => setSelectedId(submission.id)} className="min-w-0 flex-1 text-left">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={`truncate text-sm ${active ? 'font-semibold text-navy' : 'font-medium text-gray-900'}`}>{heading(d, form.name)}</span>
                        <span className="shrink-0 text-[11px] text-gray-400">{ago(submission.createdAt)}</span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[submission.status || 'NEW']}`} aria-hidden="true" />
                        <span className="truncate">{form.name}</span>
                        {overdue(submission) && <span className="font-semibold text-red-700">· Overdue</span>}
                        {dupIds.has(submission.id) && <span className="font-semibold text-amber-800">· Duplicate</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      {selected ? (
        <Detail
          key={selected.submission.id}
          row={selected}
          archived={view === 'archived'}
          currentUser={currentUser}
          onChange={() => router.refresh()}
        />
      ) : (
        <p className="text-sm text-gray-400">Select a submission.</p>
      )}
    </div>
  );
}

function Detail({ row, archived, currentUser, onChange }: { row: Row; archived: boolean; currentUser?: string; onChange: () => void }) {
  const { form, submission } = row;
  const data = submission.data ?? {};
  const email = submitterEmail(data);
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const toast = useToast();
  const confirmDialog = useConfirm();
  const [tab, setTab] = useState<'reply' | 'note'>('reply');
  const [subject, setSubject] = useState(`Re: ${form.name} - World Direct Link`);
  const [replyBody, setReplyBody] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [assignee, setAssignee] = useState(submission.assignee ?? '');
  const status = submission.status || 'NEW';

  function run(action: () => Promise<{ ok: boolean; error?: string }>, success?: string, after?: () => void) {
    setError('');
    start(async () => {
      const res = await action();
      if (res.ok) { if (success) toast(success, 'success'); after?.(); onChange(); }
      else setError(res.error ?? 'Something went wrong');
    });
  }
  const saveAssignee = (name: string) => run(() => setSubmissionStatusAction(submission.id, status, name));
  async function archive() {
    if (await confirmDialog({ title: 'Archive submission', message: 'It moves to the Archived view but is kept on record.', confirmLabel: 'Archive' })) {
      run(() => archiveSubmissionAction(submission.id), 'Submission archived');
    }
  }
  async function remove() {
    if (await confirmDialog({ title: 'Delete submission', message: 'Permanently delete this submission and its case history? This cannot be undone.', danger: true, confirmLabel: 'Delete' })) {
      run(() => deleteSubmissionAction(submission.id), 'Submission deleted');
    }
  }

  const messages = submission.messages ?? [];
  const fields = Object.entries(data).filter(([k]) => !k.startsWith('_'));

  return (
    <div className="min-w-0 space-y-5 rounded-xl border border-gray-200 bg-white p-5">
      {/* Header: who / what, status, overflow actions */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-gray-900">{heading(data, form.name)}</h2>
          <p className="mt-0.5 text-xs text-gray-500">
            {form.name} · {when(submission.createdAt)}{email ? ` · ${email}` : ' · no email on file'}
            {overdue(submission) && <span className="font-semibold text-red-700"> · Overdue</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={status}
            disabled={pending}
            onChange={(e) => run(() => setSubmissionStatusAction(submission.id, e.target.value, submission.assignee ?? undefined))}
            className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm"
            aria-label="Status"
          >
            {STATUSES.map((st) => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
          </select>
          <RowMenu
            items={[
              archived
                ? { label: 'Restore from archive', onClick: () => run(() => unarchiveSubmissionAction(submission.id), 'Submission restored') }
                : { label: 'Archive', onClick: archive },
              { label: 'Delete permanently', onClick: remove, danger: true },
            ]}
          />
        </div>
      </div>

      {/* Assignment */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-gray-500">Assigned to</span>
        <input
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          onBlur={() => { if (assignee.trim() !== (submission.assignee ?? '')) saveAssignee(assignee.trim()); }}
          placeholder="Unassigned"
          className="min-w-[140px] flex-1 rounded-lg border border-gray-200 px-2.5 py-1 text-sm sm:max-w-[220px]"
        />
        {currentUser && submission.assignee !== currentUser && (
          <button onClick={() => { setAssignee(currentUser); saveAssignee(currentUser); }} disabled={pending} className="text-xs font-semibold text-navy hover:underline">
            Assign to me
          </button>
        )}
      </div>

      {/* Submitted fields */}
      <dl className="grid gap-x-6 gap-y-3 border-t border-gray-100 pt-4 sm:grid-cols-2">
        {fields.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{titleize(k)}</dt>
            <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm text-gray-800">{fmt(v)}</dd>
          </div>
        ))}
      </dl>

      {/* Case history */}
      {messages.length > 0 && (
        <div className="border-t border-gray-100 pt-4">
          <h3 className="mb-2 text-sm font-semibold text-gray-900">Case history</h3>
          <ol className="space-y-3">
            {messages.map((m) => (
              <li key={m.id} className={`border-l-2 pl-3 text-sm ${m.kind === 'REPLY' ? 'border-green-500' : 'border-gray-300'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500">
                  <span className="font-semibold">
                    {m.kind === 'REPLY' ? `Email reply${m.toEmail ? ` to ${m.toEmail}` : ''}` : 'Internal note'}
                    {m.authorName ? ` · ${m.authorName}` : ''}
                  </span>
                  <span>{when(m.createdAt)}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-gray-800">{m.body}</p>
                {m.emailError && <p className="mt-1 text-xs text-red-600">Email failed: {m.emailError}</p>}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Composer */}
      <div className="border-t border-gray-100 pt-4">
        <div className="mb-3 flex items-center gap-4 text-sm">
          {(['reply', 'note'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`border-b-2 pb-1 font-semibold ${tab === t ? 'border-gold text-navy' : 'border-transparent text-gray-500 hover:text-navy'}`}>
              {t === 'reply' ? 'Email reply' : 'Internal note'}
            </button>
          ))}
          {tab === 'reply' && (
            <select
              onChange={(e) => { const c = CANNED[Number(e.target.value)]; if (c) setReplyBody(c.body.replace(/\{name\}/g, submitterFirstName(data))); e.target.selectedIndex = 0; }}
              className="ml-auto rounded-lg border border-gray-200 px-2 py-1 text-xs"
              defaultValue=""
              aria-label="Insert a template"
            >
              <option value="" disabled>Insert template…</option>
              {CANNED.map((c, i) => <option key={c.label} value={i}>{c.label}</option>)}
            </select>
          )}
        </div>
        {tab === 'reply' ? (
          email ? (
            <div className="space-y-2">
              <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              <textarea value={replyBody} onChange={(e) => setReplyBody(e.target.value)} rows={6} placeholder={`Write your reply to ${email}…`} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
              <Button size="sm" onClick={() => run(() => replySubmissionAction(submission.id, subject, replyBody), 'Reply sent', () => setReplyBody(''))} disabled={pending || !replyBody.trim()}>
                {pending ? 'Sending…' : 'Send reply'}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-gray-500">No email address on this submission - add an internal note instead.</p>
          )
        ) : (
          <div className="space-y-2">
            <textarea value={noteBody} onChange={(e) => setNoteBody(e.target.value)} rows={3} placeholder="Internal note (not emailed)…" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            <Button size="sm" variant="secondary" onClick={() => run(() => addSubmissionNoteAction(submission.id, noteBody), 'Note added', () => setNoteBody(''))} disabled={pending || !noteBody.trim()}>
              {pending ? 'Saving…' : 'Add note'}
            </Button>
          </div>
        )}
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      </div>
    </div>
  );
}
