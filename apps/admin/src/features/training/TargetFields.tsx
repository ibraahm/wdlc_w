'use client';

import { inputCls, labelCls } from '@/components/ui-admin';
import type { AgentOption, CourseOption } from './targets';

/** What an assignment or exception is aimed at: a course, for one agent or a whole branch. */
export type TrainingTarget = { courseId: string; kind: 'agent' | 'branch'; agentId: string; branchCode: string };

export const NO_TARGET: TrainingTarget = { courseId: '', kind: 'agent', agentId: '', branchCode: '' };

export function targetProblem(t: TrainingTarget): string | null {
  if (!t.courseId) return 'Choose a course.';
  if (t.kind === 'agent' && !t.agentId) return 'Choose an agent.';
  if (t.kind === 'branch' && !t.branchCode.trim()) return 'Enter a branch code.';
  return null;
}

/** The target as the backend takes it. */
export function targetInput(t: TrainingTarget) {
  return {
    courseId: t.courseId,
    agentId: t.kind === 'agent' ? t.agentId : undefined,
    branchCode: t.kind === 'branch' ? t.branchCode.trim().toUpperCase() : undefined,
  };
}

type FieldProps = { id: string; value: TrainingTarget; onChange: (next: TrainingTarget) => void };

export function CourseField({ id, value, onChange, courses }: FieldProps & { courses: CourseOption[] }) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>Course</label>
      <select id={id} value={value.courseId} onChange={(e) => onChange({ ...value, courseId: e.target.value })} className={inputCls}>
        <option value="">Select a course…</option>
        {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
      </select>
    </div>
  );
}

export function AgentOrBranchField({ id, label, value, onChange, agents }: FieldProps & { label: string; agents: AgentOption[] }) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <div className="flex gap-2">
        <select id={id} value={value.kind} onChange={(e) => onChange({ ...value, kind: e.target.value as TrainingTarget['kind'] })} className={inputCls} style={{ maxWidth: '110px' }}>
          <option value="agent">Agent</option>
          <option value="branch">Branch</option>
        </select>
        {value.kind === 'agent' ? (
          <select aria-label="Agent" value={value.agentId} onChange={(e) => onChange({ ...value, agentId: e.target.value })} className={inputCls}>
            <option value="">Select an agent…</option>
            {agents.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.email})</option>)}
          </select>
        ) : (
          <input aria-label="Branch code" value={value.branchCode} onChange={(e) => onChange({ ...value, branchCode: e.target.value })} placeholder="Branch code" className={inputCls} />
        )}
      </div>
    </div>
  );
}
