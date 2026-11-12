'use client';

import { inputCls, labelCls } from '@/components/ui-admin';

export const AUDIENCE_LABEL: Record<string, string> = { ALL: 'Everyone', STATE: 'By state', AGENT: 'By agent' };

const AUDIENCE_CHOICES = [
  { value: 'ALL', label: 'Everyone', desc: 'All agents and tellers' },
  { value: 'STATE', label: 'Certain states', desc: 'Only branches in chosen states' },
  { value: 'AGENT', label: 'Certain agents', desc: 'Only specific branch codes' },
];

/** Who a course or resource is shown to: everyone, chosen states, or chosen branches. */
export function AudienceFields({
  audience, targetStates, targetBranches, onChange,
}: {
  audience: string; targetStates: string; targetBranches: string;
  onChange: (patch: { audience?: string; targetStates?: string; targetBranches?: string }) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {AUDIENCE_CHOICES.map((c) => {
          const active = audience === c.value;
          return (
            <button
              key={c.value}
              type="button"
              onClick={() => onChange({ audience: c.value })}
              className={`text-left rounded-lg border p-3 transition ${active ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' : 'border-gray-200 hover:border-gray-300 bg-white'}`}
            >
              <div className="flex items-center gap-2">
                <span className={`w-3.5 h-3.5 rounded-full border-2 ${active ? 'border-blue-600 bg-blue-600' : 'border-gray-300'}`} />
                <span className="text-sm font-medium text-gray-900">{c.label}</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">{c.desc}</p>
            </button>
          );
        })}
      </div>
      {audience === 'STATE' && (
        <div>
          <label className={labelCls}>Which states? Enter 2-letter codes, separated by commas.</label>
          <input value={targetStates} onChange={(e) => onChange({ targetStates: e.target.value })} placeholder="e.g. GA, TX, FL" className={inputCls} />
          <p className="text-xs text-gray-500 mt-1">An agent sees this if their branch operates in any of these states.</p>
        </div>
      )}
      {audience === 'AGENT' && (
        <div>
          <label className={labelCls}>Which agents? Enter their branch codes, separated by commas.</label>
          <input value={targetBranches} onChange={(e) => onChange({ targetBranches: e.target.value })} placeholder="e.g. uswdlc, abc123" className={inputCls} />
          <p className="text-xs text-gray-500 mt-1">Only users belonging to these branches will see it.</p>
        </div>
      )}
    </div>
  );
}
