'use client';

import { useState } from 'react';
import { DOLLAR_VOLUMES, DEFAULT_DOLLAR_VOLUME, LOCATION_COUNTS, DEFAULT_LOCATIONS } from '@wdlc/shared/agent-application/options';
import { useToastAction } from '@/lib/use-toast-action';
import type { AgentApplication } from '@/features/applications/types';
import { updateApplicationDetailsAction } from '@/features/applications/actions';

// Volume & locations: shows the stored value, or the current default marked
// as such for legacy applications, with an inline editor for managers.
export function VolumeLocationsDetail({ a, canEdit }: { a: AgentApplication; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);
  const [vol, setVol] = useState(DOLLAR_VOLUMES.includes(a.anticipatedDollarVolume ?? '') ? a.anticipatedDollarVolume! : DEFAULT_DOLLAR_VOLUME);
  const [loc, setLoc] = useState(LOCATION_COUNTS.includes(a.totalLocations ?? '') ? a.totalLocations! : DEFAULT_LOCATIONS);
  const { runWithToast, pending } = useToastAction();

  const storedVol = a.anticipatedDollarVolume || a.monthlyVolume;
  const display = (stored: string | null | undefined, fallback: string) =>
    stored ? (
      <dd className="mt-1 text-sm text-gray-800">{stored}</dd>
    ) : (
      <dd className="mt-1 text-sm text-gray-500">
        {fallback} <span className="text-[11px] italic text-gray-400">(default - not provided by applicant)</span>
      </dd>
    );

  function save() {
    runWithToast(() => updateApplicationDetailsAction(a.id, { anticipatedDollarVolume: vol, totalLocations: loc }), 'Volume & locations updated', () => setEditing(false));
  }

  if (editing) {
    return (
      <div className="rounded-lg border border-navy/20 bg-blue-50/40 px-3 py-2 sm:col-span-2">
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Anticipated volume &amp; locations</dt>
        <dd className="mt-2 flex flex-wrap items-center gap-2">
          <select value={vol} onChange={(e) => setVol(e.target.value)} className="rounded-lg border border-gray-300 px-2 py-1.5 text-xs">
            {DOLLAR_VOLUMES.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={loc} onChange={(e) => setLoc(e.target.value)} className="rounded-lg border border-gray-300 px-2 py-1.5 text-xs">
            {LOCATION_COUNTS.map((n) => <option key={n} value={n}>{n} location{n === '1' ? '' : 's'}</option>)}
          </select>
          <button type="button" onClick={save} disabled={pending} className="rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
            {pending ? 'Saving…' : 'Save'}
          </button>
          <button type="button" onClick={() => setEditing(false)} className="text-xs text-gray-500 hover:underline">Cancel</button>
        </dd>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Anticipated monthly volume (USD)</dt>
        {display(storedVol, DEFAULT_DOLLAR_VOLUME)}
        {canEdit && (
          <button type="button" onClick={() => setEditing(true)} className="mt-1 text-[11px] font-semibold text-navy hover:underline">Edit</button>
        )}
      </div>
      <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Total locations</dt>
        {display(a.totalLocations, DEFAULT_LOCATIONS)}
        {canEdit && (
          <button type="button" onClick={() => setEditing(true)} className="mt-1 text-[11px] font-semibold text-navy hover:underline">Edit</button>
        )}
      </div>
    </>
  );
}

// Additional comments: read-only by default, inline textarea editor for managers.
export function EditableComments({ a, canEdit }: { a: AgentApplication; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(a.comments ?? '');
  const { runWithToast, pending } = useToastAction();

  function save() {
    runWithToast(() => updateApplicationDetailsAction(a.id, { comments: text }), 'Comments updated', () => setEditing(false));
  }

  if (editing) {
    return (
      <div>
        <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Additional comments</dt>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="Add a note about this applicant…"
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/30"
        />
        <div className="mt-2 flex items-center gap-2">
          <button type="button" onClick={save} disabled={pending} className="rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
            {pending ? 'Saving…' : 'Save'}
          </button>
          <button type="button" onClick={() => { setText(a.comments ?? ''); setEditing(false); }} className="text-xs text-gray-500 hover:underline">Cancel</button>
          <span className="ml-auto text-[11px] text-gray-400">{text.length}/2000</span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Comments</dt>
      <dd className="mt-1 whitespace-pre-wrap text-sm text-gray-800">
        {a.comments || <span className="italic text-gray-400">None</span>}
      </dd>
      {canEdit && (
        <button type="button" onClick={() => setEditing(true)} className="mt-1 text-[11px] font-semibold text-navy hover:underline">Edit</button>
      )}
    </div>
  );
}
