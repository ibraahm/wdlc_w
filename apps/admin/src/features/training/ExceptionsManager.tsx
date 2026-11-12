'use client';

import { useAction } from '@/lib/use-action';
import { useState } from 'react';
import { createExceptionAction, decideExceptionAction } from '@/features/training/actions';
import type { TrainingException } from '@/features/training/types';
import type { AgentOption, CourseOption } from '@/features/training/targets';
import { AgentOrBranchField, CourseField, NO_TARGET, targetInput, targetProblem } from '@/features/training/TargetFields';
import { inputCls, labelCls } from '@/components/ui-admin';

const TYPES = [
  { value: 'WAIVER', label: 'Waiver (excuse entirely)' },
  { value: 'EXTENSION', label: 'Extension (move deadline)' },
  { value: 'EQUIVALENCY', label: 'Equivalency (credit prior training)' },
];


function fmtDate(d: string | null) {
  return d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '-';
}

function statusBadge(s: string, expired: boolean) {
  if (s === 'APPROVED' && expired) return <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">Expired</span>;
  const map: Record<string, string> = {
    PENDING: 'bg-amber-50 text-amber-700',
    APPROVED: 'bg-green-50 text-green-700',
    REJECTED: 'bg-red-50 text-red-700',
  };
  return <span className={`text-xs px-2 py-0.5 rounded-full ${map[s] ?? 'bg-gray-100 text-gray-600'}`}>{s.charAt(0) + s.slice(1).toLowerCase()}</span>;
}

export default function ExceptionsManager({
  initialExceptions,
  courses,
  agents,
  canDecide,
  canRequest = true,
}: {
  initialExceptions: TrainingException[];
  courses: CourseOption[];
  agents: AgentOption[];
  canDecide: boolean;
  canRequest?: boolean;
}) {
  const { run, pending: isPending, error, setError } = useAction();

  const [target, setTarget] = useState(NO_TARGET);
  const [type, setType] = useState('WAIVER');
  const [reason, setReason] = useState('');
  const [expiresAt, setExpiresAt] = useState('');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = targetProblem(target);
    if (problem) { setError(problem); return; }
    if (!reason.trim()) { setError('A reason is required.'); return; }
    if (type === 'EXTENSION' && !expiresAt) { setError('An extension needs a new deadline.'); return; }
    run(
      () => createExceptionAction({ ...targetInput(target), type, reason: reason.trim(), expiresAt: expiresAt || null }),
      { onDone: () => { setTarget({ ...NO_TARGET, kind: target.kind }); setType('WAIVER'); setReason(''); setExpiresAt(''); } },
    );
  }

  function decide(id: string, status: 'APPROVED' | 'REJECTED') {
    run(() => decideExceptionAction(id, status));
  }

  return (
    <div className="space-y-6">
      {canRequest && (
      <form onSubmit={submit} className="bg-gray-100 border border-gray-200 rounded-lg p-4 space-y-3">
        <h2 className="font-semibold text-gray-900 text-sm">Request an exception</h2>
        {error && <div role="alert" className="rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CourseField id="exc-course" value={target} onChange={setTarget} courses={courses} />
          <div>
            <label htmlFor="exc-type" className={labelCls}>Type</label>
            <select id="exc-type" value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <AgentOrBranchField id="exc-target" label="For" value={target} onChange={setTarget} agents={agents} />
          <div>
            <label htmlFor="exc-expires" className={labelCls}>{type === 'EXTENSION' ? 'New deadline' : 'Expires (optional)'}</label>
            <input id="exc-expires" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div>
          <label htmlFor="exc-reason" className={labelCls}>Reason</label>
          <input id="exc-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} className={inputCls} placeholder="e.g. Completed equivalent state-certified course on file" />
        </div>
        <button type="submit" disabled={isPending} className="rounded-md bg-gray-900 text-white text-sm px-4 py-2 disabled:opacity-50">
          {isPending ? 'Saving…' : 'Submit request'}
        </button>
      </form>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b border-gray-100">
              <th scope="col" className="p-3 font-medium">Course</th>
              <th scope="col" className="p-3 font-medium">For</th>
              <th scope="col" className="p-3 font-medium">Type</th>
              <th scope="col" className="p-3 font-medium">Reason</th>
              <th scope="col" className="p-3 font-medium">Expires</th>
              <th scope="col" className="p-3 font-medium">Status</th>
              <th scope="col" className="p-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {initialExceptions.length === 0 && (
              <tr><td colSpan={7} className="p-4 text-gray-500">No exceptions yet.</td></tr>
            )}
            {initialExceptions.map((x) => (
              <tr key={x.id} className="border-b border-gray-50 align-top">
                <td className="p-3 text-gray-800">{x.courseTitle}</td>
                <td className="p-3 text-gray-600">{x.agentName ?? (x.branchCode ? `Branch ${x.branchCode}` : '-')}</td>
                <td className="p-3 text-gray-600">{x.type.charAt(0) + x.type.slice(1).toLowerCase()}</td>
                <td className="p-3 text-gray-500 max-w-xs">{x.reason}</td>
                <td className="p-3 text-gray-600">{fmtDate(x.expiresAt)}</td>
                <td className="p-3">{statusBadge(x.status, x.expired)}</td>
                <td className="p-3 text-right whitespace-nowrap">
                  {canDecide && x.status === 'PENDING' ? (
                    <div className="flex gap-2 justify-end">
                      <button onClick={() => decide(x.id, 'APPROVED')} disabled={isPending} className="text-xs text-green-700 hover:underline disabled:opacity-50">Approve</button>
                      <button onClick={() => decide(x.id, 'REJECTED')} disabled={isPending} className="text-xs text-red-700 hover:underline disabled:opacity-50">Reject</button>
                    </div>
                  ) : <span className="text-gray-500">-</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
