'use client';

import { useAction } from '@/lib/use-action';
import { useState } from 'react';
import { createAssignmentAction, updateAssignmentAction } from '@/features/training/actions';
import type { TrainingAssignment } from '@/features/training/types';
import type { AgentOption, CourseOption } from '@/features/training/targets';
import { AgentOrBranchField, CourseField, NO_TARGET, targetInput, targetProblem } from '@/features/training/TargetFields';

const REASONS = [
  { value: 'NEW_HIRE', label: 'New hire' },
  { value: 'ANNUAL', label: 'Annual refresher' },
  { value: 'HAZARD', label: 'Safety / hazard exposure' },
  { value: 'ROLE', label: 'Role / position' },
  { value: 'REMEDIATION', label: 'Incident remediation' },
  { value: 'OTHER', label: 'Other' },
];
const REASON_LABEL: Record<string, string> = Object.fromEntries(REASONS.map((r) => [r.value, r.label]));

import { inputCls, labelCls } from '@/components/ui-admin';


function fmtDate(d: string | null) {
  return d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '-';
}

export default function AssignmentsManager({
  initialAssignments,
  courses,
  agents,
}: {
  initialAssignments: TrainingAssignment[];
  courses: CourseOption[];
  agents: AgentOption[];
}) {
  const { run, pending: isPending, error, setError } = useAction();

  const [target, setTarget] = useState(NO_TARGET);
  const [reason, setReason] = useState('NEW_HIRE');
  const [dueAt, setDueAt] = useState('');
  const [note, setNote] = useState('');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = targetProblem(target);
    if (problem) { setError(problem); return; }
    run(
      () => createAssignmentAction({ ...targetInput(target), reason, note: note.trim() || undefined, dueAt: dueAt || null }),
      { onDone: () => { setTarget({ ...NO_TARGET, kind: target.kind }); setReason('NEW_HIRE'); setDueAt(''); setNote(''); } },
    );
  }

  function toggleActive(a: TrainingAssignment) {
    run(() => updateAssignmentAction(a.id, { active: !a.active }));
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="bg-gray-100 border border-gray-200 rounded-lg p-4 space-y-3">
        <h2 className="font-semibold text-gray-900 text-sm">New assignment</h2>
        {error && <div role="alert" className="rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CourseField id="asn-course" value={target} onChange={setTarget} courses={courses} />
          <div>
            <label htmlFor="asn-reason" className={labelCls}>Reason</label>
            <select id="asn-reason" value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls}>
              {REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <AgentOrBranchField id="asn-target" label="Assign to" value={target} onChange={setTarget} agents={agents} />
          <div>
            <label htmlFor="asn-due" className={labelCls}>Due date (optional)</label>
            <input id="asn-due" type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div>
          <label htmlFor="asn-note" className={labelCls}>Note (optional)</label>
          <input id="asn-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={inputCls} placeholder="e.g. Required after the Q2 policy update" />
        </div>
        <button type="submit" disabled={isPending} className="rounded-md bg-gray-900 text-white text-sm px-4 py-2 disabled:opacity-50">
          {isPending ? 'Saving…' : 'Create assignment'}
        </button>
      </form>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b border-gray-100">
              <th scope="col" className="p-3 font-medium">Course</th>
              <th scope="col" className="p-3 font-medium">Target</th>
              <th scope="col" className="p-3 font-medium">Reason</th>
              <th scope="col" className="p-3 font-medium">Due</th>
              <th scope="col" className="p-3 font-medium">Status</th>
              <th scope="col" className="p-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {initialAssignments.length === 0 && (
              <tr><td colSpan={6} className="p-4 text-gray-500">No assignments yet.</td></tr>
            )}
            {initialAssignments.map((a) => (
              <tr key={a.id} className="border-b border-gray-50">
                <td className="p-3 text-gray-800">{a.courseTitle}</td>
                <td className="p-3 text-gray-600">{a.agentName ? `${a.agentName}` : a.branchCode ? `Branch ${a.branchCode}` : '-'}</td>
                <td className="p-3 text-gray-600">{REASON_LABEL[a.reason] ?? a.reason}</td>
                <td className="p-3 text-gray-600">{fmtDate(a.dueAt)}</td>
                <td className="p-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${a.active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {a.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <button onClick={() => toggleActive(a)} disabled={isPending} className="text-xs text-gray-600 hover:text-gray-900 underline disabled:opacity-50">
                    {a.active ? 'Deactivate' : 'Reactivate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
