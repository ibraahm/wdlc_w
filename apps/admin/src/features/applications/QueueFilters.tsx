'use client';

import { STATUSES } from '@/features/applications/review';

function CountCard({ label, value, active, onClick }: {
  label: string;
  value: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border px-4 py-3 text-left transition-colors ${
        active ? 'border-navy bg-navy text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-navy/40'
      }`}
    >
      <span className="block text-2xl font-bold">{value}</span>
      <span className={`text-xs ${active ? 'text-white/75' : 'text-gray-400'}`}>{label}</span>
    </button>
  );
}

export type StatusFilter = 'ALL' | (typeof STATUSES)[number];

/** The status count cards and the saved views above the queue. */
export default function QueueFilters({
  counts,
  awaitingDdCount,
  archivedCount,
  viewArchived,
  statusFilter,
  awaitingDdOnly,
  setViewArchived,
  setStatusFilter,
  setAwaitingDdOnly,
}: {
  counts: Record<string, number>;
  awaitingDdCount: number;
  archivedCount: number;
  viewArchived: boolean;
  statusFilter: StatusFilter;
  awaitingDdOnly: boolean;
  setViewArchived: (archived: boolean) => void;
  setStatusFilter: (status: StatusFilter) => void;
  setAwaitingDdOnly: (only: boolean) => void;
}) {
  return (
    <>
      <div className="grid gap-3 md:grid-cols-5">
        <CountCard label="All applications" value={counts.ALL} active={!viewArchived && statusFilter === 'ALL'} onClick={() => { setViewArchived(false); setStatusFilter('ALL'); }} />
        {STATUSES.map((status) => (
          <CountCard
            key={status}
            label={status.replace(/_/g, ' ')}
            value={counts[status] ?? 0}
            active={!viewArchived && statusFilter === status}
            onClick={() => { setViewArchived(false); setStatusFilter(status); }}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        <span className="self-center text-xs font-medium text-gray-400">Saved views:</span>
        <button
          onClick={() => { setViewArchived(false); setAwaitingDdOnly(false); setStatusFilter('ALL'); }}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${!viewArchived && !awaitingDdOnly && statusFilter === 'ALL' ? 'bg-navy text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          All ({counts.ALL})
        </button>
        <button
          onClick={() => { setViewArchived(false); setStatusFilter('NEW'); setAwaitingDdOnly(false); }}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${!viewArchived && statusFilter === 'NEW' && !awaitingDdOnly ? 'bg-navy text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          Needs triage ({counts.NEW ?? 0})
        </button>
        <button
          onClick={() => { setViewArchived(false); setAwaitingDdOnly(true); setStatusFilter('ALL'); }}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${!viewArchived && awaitingDdOnly ? 'bg-navy text-white' : awaitingDdCount > 0 ? 'bg-amber-100 text-amber-700 hover:bg-amber-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          Awaiting DD file ({awaitingDdCount})
        </button>
        <button
          onClick={() => { setViewArchived(true); setAwaitingDdOnly(false); setStatusFilter('ALL'); }}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${viewArchived ? 'bg-navy text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          Archived{viewArchived ? ` (${archivedCount})` : ''}
        </button>
      </div>
    </>
  );
}
