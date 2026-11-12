'use client';

import { searchMatcher } from '@/lib/search';
import { useMemo, useState } from 'react';
import { useBulkSelection } from '@/lib/use-bulk-selection';
import { useToastAction } from '@/lib/use-toast-action';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { AgentApplication, ApplicantFields, ApplicationAddress } from '@/features/applications/types';
import {
  setApplicationStatusAction,
  deleteApplicationAction,
  archiveApplicationAction,
  unarchiveApplicationAction,
  forceDeleteApplicationAction,
  updateApplicationAddressAction,
  updateApplicantAction,
  bulkArchiveApplicationsAction,
  bulkUnarchiveApplicationsAction,
} from '@/features/applications/actions';
import { useToast, useConfirm } from '@/components/ui/Feedback';
import { Button, EmptyState } from '@/components/ui-admin';
import RowMenu from '@/components/RowMenu';
import { ErrorBox } from '@/components/page';
import { addressLine, businessName, fullName } from '@/features/applications/display';
import { archivedApplicationsPath, ddFilePath, paths } from '@/lib/routes';
import AddressEditor from '@/features/applications/AddressEditor';
import ApplicantEditor from '@/features/applications/ApplicantEditor';
import ApplicationPacket from '@/features/applications/ApplicationPacket';
import QueueFilters, { type StatusFilter } from '@/features/applications/QueueFilters';
import { completeness, reviewFlags, statusClasses } from '@/features/applications/review';

export default function ApplicationsManager({
  applications,
  archivedApplications,
  canApprove,
  canManage,
  canHardDelete,
  initialExpandedId,
  viewArchived,
}: {
  applications: AgentApplication[];
  archivedApplications: AgentApplication[];
  canApprove: boolean;
  canManage: boolean;
  canHardDelete: boolean;
  initialExpandedId?: string;
  // Server-driven: archived records are only fetched when ?view=archived is
  // set, so the (rarely used) archive doesn't weigh down every page load.
  viewArchived: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const confirmDialog = useConfirm();
  const { run, runWithToast, pending: isPending, error } = useToastAction();
  const { picked, toggle: togglePick, setAll, clear: clearPicked, runBulk, pending: bulkPending } = useBulkSelection('application');
  const [expanded, setExpanded] = useState<string | null>(initialExpandedId ?? null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [query, setQuery] = useState('');
  const [awaitingDdOnly, setAwaitingDdOnly] = useState(false);
  const [editingAddress, setEditingAddress] = useState<string | null>(null);
  const [editingApplicant, setEditingApplicant] = useState<string | null>(null);

  // Switching views navigates (the archived list is server-fetched on demand).
  function setViewArchived(archived: boolean) {
    if (archived === viewArchived) return;
    router.push(archived ? archivedApplicationsPath : paths.applications);
  }

  const counts = useMemo(() => {
    const next: Record<string, number> = { ALL: applications.length, NEW: 0, REVIEWING: 0, APPROVED: 0, REJECTED: 0 };
    for (const app of applications) next[app.status] = (next[app.status] ?? 0) + 1;
    return next;
  }, [applications]);

  // Approved leads that don't yet have a DD file opened - the onboarding gap.
  const awaitingDdCount = useMemo(
    () => applications.filter((a) => a.status === 'APPROVED' && !a.ddFile).length,
    [applications],
  );

  const visible = useMemo(() => {
    const matches = searchMatcher(query);
    const source = viewArchived ? archivedApplications : applications;
    return source.filter((app) => {
      if (!viewArchived) {
        if (statusFilter !== 'ALL' && app.status !== statusFilter) return false;
        if (awaitingDdOnly && !(app.status === 'APPROVED' && !app.ddFile)) return false;
      }
      return matches(fullName(app), app.company, app.email, app.businessPhone, addressLine(app), app.productsOffered);
    });
  }, [applications, archivedApplications, query, statusFilter, awaitingDdOnly, viewArchived]);

  function changeStatus(id: string, status: string) {
    run(() => setApplicationStatusAction(id, status));
  }

  async function remove(a: AgentApplication) {
    if (a.status === 'APPROVED' || a.ddFile) {
      toast('Approved or DD-linked applications are locked. Archive it, or use permanent delete (no evidence only).', 'error');
      return;
    }
    if (!(await confirmDialog({ title: 'Delete application', message: `Delete the unapproved application for ${businessName(a)}? This keeps audit history but removes the lead from review.`, danger: true, confirmLabel: 'Delete' }))) return;
    runWithToast(() => deleteApplicationAction(a.id), 'Application deleted');
  }

  async function archive(a: AgentApplication) {
    if (!(await confirmDialog({ title: 'Archive application', message: `Hide ${businessName(a)} from the active queue${a.ddFile ? ' (with its DD file)' : ''}? It's kept on record and can be restored later.`, confirmLabel: 'Archive' }))) return;
    runWithToast(() => archiveApplicationAction(a.id), 'Application archived');
  }

  function unarchive(a: AgentApplication) {
    runWithToast(() => unarchiveApplicationAction(a.id), 'Application restored');
  }

  async function forceDelete(a: AgentApplication) {
    if (!(await confirmDialog({ title: 'Permanently delete', message: `Permanently delete ${businessName(a)}${a.ddFile ? ', its DD file and any collected documents' : ''}? This cannot be undone. Consider Archive to keep the record.`, danger: true, confirmLabel: 'Delete forever' }))) return;
    runWithToast(() => forceDeleteApplicationAction(a.id), 'Application permanently deleted');
  }

  function saveAddress(id: string, address: ApplicationAddress) {
    runWithToast(() => updateApplicationAddressAction(id, address), 'Address updated', () => setEditingAddress(null));
  }

  function saveApplicant(id: string, fields: ApplicantFields) {
    runWithToast(() => updateApplicantAction(id, fields), 'Applicant updated', () => setEditingApplicant(null));
  }

  if (applications.length === 0 && archivedApplications.length === 0) {
    return (
      <EmptyState
        icon="A"
        title="No agent applications yet"
        description="Submissions from the public Become an Agent form will appear here for review. Approving an application opens its due-diligence file automatically."
        actionHref={paths.dd}
        actionLabel="Go to Due Diligence"
      />
    );
  }

  return (
    <div className="space-y-5">
      <ErrorBox>{error}</ErrorBox>

      <QueueFilters
        counts={counts}
        awaitingDdCount={awaitingDdCount}
        archivedCount={archivedApplications.length}
        viewArchived={viewArchived}
        statusFilter={statusFilter}
        awaitingDdOnly={awaitingDdOnly}
        setViewArchived={setViewArchived}
        setStatusFilter={setStatusFilter}
        setAwaitingDdOnly={setAwaitingDdOnly}
      />

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">{viewArchived ? 'Archived applications' : 'Review queue'}</h2>
          <p className="text-xs text-gray-400">
            {viewArchived
              ? 'Hidden from the active queue but kept on record. Restore to bring back, or permanently delete (no evidence only).'
              : 'Approve opens a linked DD file. Approved records are locked - archive or permanently delete instead.'}
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center md:w-auto">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, business, email, phone, address"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm sm:w-80"
          />
          <a
            href={`/api/applications/export${viewArchived ? '?archived=true' : ''}`}
            className="shrink-0 rounded-lg border border-gray-300 px-3 py-2 text-center text-xs font-semibold text-gray-700 hover:bg-gray-50"
            title="Download the current queue as an Excel spreadsheet"
          >
            ⬇ Export Excel
          </a>
        </div>
      </div>

      {canManage && visible.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 text-gray-500">
            <input
              type="checkbox"
              checked={visible.every((a) => picked.has(a.id))}
              onChange={(e) => setAll(visible.map((a) => a.id), e.target.checked)}
              className="h-3.5 w-3.5"
            />
            Select all
          </label>
          {picked.size > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-navy/20 bg-navy/5 px-3 py-1.5">
              <span className="font-semibold text-navy">{picked.size} selected</span>
              {viewArchived ? (
                <button onClick={() => runBulk(bulkUnarchiveApplicationsAction, 'Restored')} disabled={isPending || bulkPending} className="font-semibold text-navy hover:underline disabled:opacity-50">Restore</button>
              ) : (
                <button onClick={() => runBulk(bulkArchiveApplicationsAction, 'Archived', { confirmFirst: { title: 'Archive applications', message: `Archive ${picked.size} application(s)? They move to the Archived view (DD files included).`, confirmLabel: 'Archive' } })} disabled={isPending} className="font-semibold text-amber-700 hover:underline disabled:opacity-50">Archive</button>
              )}
              <button onClick={clearPicked} className="text-gray-500 hover:underline">Clear</button>
            </div>
          )}
        </div>
      )}

      <div className="space-y-4">
        {visible.length === 0 && (
          <div className="rounded-xl border border-gray-200 bg-white px-4 py-8 text-center text-sm text-gray-400">
            {viewArchived ? 'No archived applications.' : 'No applications match the current filters.'}
          </div>
        )}

        {visible.map((a) => {
          const score = completeness(a);
          const flags = reviewFlags(a);
          const isExpanded = expanded === a.id;
          const locked = a.status === 'APPROVED' || !!a.ddFile;

          return (
            <article key={a.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="grid gap-4 p-4 lg:grid-cols-[1.2fr_1fr_auto]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {canManage && (
                      <input
                        type="checkbox"
                        checked={picked.has(a.id)}
                        onChange={() => togglePick(a.id)}
                        className="h-4 w-4"
                        aria-label="Select application"
                      />
                    )}
                    <h3 className="truncate text-lg font-semibold text-gray-900">{businessName(a)}</h3>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusClasses(a.status)}`}>
                      {a.status}
                    </span>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                      {a.applicantType === 'INDIVIDUAL' ? 'Individual' : 'Business'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">Owner: {fullName(a)}</p>
                  <p className="mt-1 text-xs text-gray-400">{a.email} - {a.businessPhone}</p>
                  <p className="mt-2 text-sm text-gray-700">{addressLine(a)}</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-gray-500">Application completeness</span>
                      <span className="font-semibold text-gray-700">{score}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                      <div className="h-full rounded-full bg-navy" style={{ width: `${score}%` }} />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(flags.length ? flags : ['No review flags']).map((flag) => (
                      <span key={flag} className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                        {flag}
                      </span>
                    ))}
                  </div>
                  {a.ddFile ? (
                    <Link href={ddFilePath(a.ddFile.id)} className="inline-flex text-xs font-semibold text-navy hover:underline">
                      Open DD file - {a.ddFile.stage.replace(/_/g, ' ')}
                      {a.ddFile.riskRating ? ` - ${a.ddFile.riskRating} risk` : ''}
                    </Link>
                  ) : (
                    <p className="text-xs text-gray-400">{a.status === 'APPROVED' ? 'DD file pending refresh' : 'Approve to open DD file'}</p>
                  )}
                </div>

                {/* Only the actions that fit this status are shown; the rest live in "⋯". */}
                <div className="flex flex-col gap-2 lg:w-44">
                  {viewArchived ? (
                    canManage && (
                      <Button size="sm" onClick={() => unarchive(a)} disabled={isPending}>Restore</Button>
                    )
                  ) : canApprove && a.status === 'NEW' ? (
                    <Button size="sm" onClick={() => changeStatus(a.id, 'REVIEWING')} disabled={isPending}>Start review</Button>
                  ) : canApprove && a.status === 'REVIEWING' ? (
                    <>
                      <Button size="sm" className="bg-green-700 hover:bg-green-800" onClick={() => changeStatus(a.id, 'APPROVED')} disabled={isPending}>
                        Approve + open DD
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => changeStatus(a.id, 'REJECTED')} disabled={isPending}>Reject</Button>
                    </>
                  ) : null}
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" className="flex-1" onClick={() => setExpanded(isExpanded ? null : a.id)}>
                      {isExpanded ? 'Hide packet' : 'View packet'}
                    </Button>
                    <RowMenu
                      label={`More actions for ${a.company || `${a.firstName} ${a.lastName}`}`}
                      items={[
                        { label: 'Download PDF', href: `/api/applications/${a.id}/pdf` },
                        ...(viewArchived
                          ? []
                          : [
                              ...(canApprove && a.status === 'NEW'
                                ? [
                                    { label: 'Approve + open DD', onClick: () => changeStatus(a.id, 'APPROVED'), disabled: isPending },
                                    { label: 'Reject', onClick: () => changeStatus(a.id, 'REJECTED'), disabled: isPending },
                                  ]
                                : []),
                              ...(canManage
                                ? [
                                    { label: 'Edit applicant', onClick: () => { setEditingApplicant(a.id); setEditingAddress(null); } },
                                    { label: 'Edit address', onClick: () => { setEditingAddress(a.id); setEditingApplicant(null); } },
                                    { label: 'Archive', onClick: () => archive(a), disabled: isPending },
                                  ]
                                : []),
                              ...(canApprove && !locked ? [{ label: 'Delete lead', onClick: () => remove(a), danger: true, disabled: isPending }] : []),
                            ]),
                        ...(canHardDelete && (viewArchived || locked)
                          ? [{ label: 'Delete permanently', onClick: () => forceDelete(a), danger: true, disabled: isPending }]
                          : []),
                      ]}
                    />
                  </div>
                </div>
              </div>

              {editingApplicant === a.id && !viewArchived && (
                <div className="border-t border-gray-200 bg-gray-50 p-4">
                  <ApplicantEditor
                    app={a}
                    pending={isPending}
                    onSave={(fields) => saveApplicant(a.id, fields)}
                    onCancel={() => setEditingApplicant(null)}
                  />
                </div>
              )}

              {editingAddress === a.id && !viewArchived && (
                <div className="border-t border-gray-200 bg-gray-50 p-4">
                  <AddressEditor
                    app={a}
                    pending={isPending}
                    onSave={(addr) => saveAddress(a.id, addr)}
                    onCancel={() => setEditingAddress(null)}
                  />
                </div>
              )}

              {isExpanded && <ApplicationPacket a={a} canEdit={canManage && !viewArchived} />}
            </article>
          );
        })}
      </div>
    </div>
  );
}
