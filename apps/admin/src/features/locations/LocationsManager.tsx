'use client';

import { searchMatcher } from '@/lib/search';
import { useAction } from '@/lib/use-action';
import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AdminLocation, LocationInput } from '@/features/locations/types';
import {
  createLocationAction,
  updateLocationAction,
  toggleLocationActiveAction,
  deleteLocationAction,
} from '@/features/locations/actions';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState, Toolbar } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Status';
import { FROM_LG, Table } from '@/components/ui/Table';
import { Switch } from '@/components/ui/Switch';
import { useConfirm } from '@/components/ui/use-feedback';
import { PageHeader, type PageHead } from '@/components/page';
import { StatCard } from '@/components/ui/Stat';

const EMPTY_FORM: LocationInput = {
  businessName: '',
  addressLine: '',
  city: '',
  state: '',
  zip: '',
  country: 'USA',
  publicPhone: '',
};

function LocationForm({
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial: LocationInput;
  submitLabel: string;
  busy: boolean;
  onSubmit: (data: LocationInput) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<LocationInput>(initial);

  function set<K extends keyof LocationInput>(key: K, value: LocationInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.businessName.trim() || !form.city.trim() || !form.state.trim()) return;
    onSubmit(form);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Business name" value={form.businessName} onChange={(event) => set('businessName', event.target.value)} required />
        <Field label="Public phone" value={form.publicPhone ?? ''} onChange={(event) => set('publicPhone', event.target.value)} />
        <Field
          label="Street address"
          className="md:col-span-2"
          value={form.addressLine ?? ''}
          onChange={(event) => set('addressLine', event.target.value)}
          help="The address is geocoded automatically so the pin can appear on the public map."
        />
        <Field label="City" value={form.city} onChange={(event) => set('city', event.target.value)} required />
        <div className="grid grid-cols-2 gap-4">
          <Field label="State" value={form.state} onChange={(event) => set('state', event.target.value)} required />
          <Field label="ZIP" value={form.zip ?? ''} onChange={(event) => set('zip', event.target.value)} />
        </div>
        <Field label="Country" value={form.country ?? ''} onChange={(event) => set('country', event.target.value)} />
      </div>
      <div className="form-actions">
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving...' : submitLabel}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export default function LocationsManager({ locations, head }: { locations: AdminLocation[]; head: PageHead }) {
  const router = useRouter();
  const { run, pending: isPending, error, setError } = useAction();
  const confirmDialog = useConfirm();
  const [importing, setImporting] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'ALL' | 'ACTIVE' | 'HIDDEN' | 'UNPINNED'>('ALL');
  const [importResult, setImportResult] = useState<{ created: number; updated: number; geocoded: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const activeCount = useMemo(() => locations.filter((location) => location.active).length, [locations]);
  const geocodedCount = useMemo(() => locations.filter((location) => location.latitude != null && location.longitude != null).length, [locations]);
  const hiddenCount = locations.length - activeCount;

  const visibleLocations = useMemo(() => {
    const matches = searchMatcher(query);
    return locations.filter((location) => {
      if (visibilityFilter === 'ACTIVE' && !location.active) return false;
      if (visibilityFilter === 'HIDDEN' && location.active) return false;
      if (visibilityFilter === 'UNPINNED' && location.latitude != null && location.longitude != null) return false;
      return matches(
        location.businessName,
        location.publicPhone,
        location.addressLine,
        location.city,
        location.state,
        location.zip,
        location.country,
      );
    });
  }, [locations, query, visibilityFilter]);

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setImportResult(null);
    setImporting(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch('/api/locations/import', { method: 'POST', body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || json.error || `Request failed: ${res.status}`);
      setImportResult(json);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function handleCreate(data: LocationInput) {
    run(() => createLocationAction(data), { onDone: () => setAdding(false) });
  }

  function handleUpdate(id: string, data: LocationInput) {
    run(() => updateLocationAction(id, data), { onDone: () => setEditingId(null) });
  }

  function toggleActive(id: string, active: boolean) {
    run(() => toggleLocationActiveAction(id, active));
  }

  async function remove(id: string) {
    if (!(await confirmDialog({ title: 'Delete location', message: 'Delete this location from the public map? This cannot be undone.', danger: true, confirmLabel: 'Delete' }))) return;
    run(() => deleteLocationAction(id));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        {...head}
        actions={
          <>
            <label className="btn btn-secondary focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-navy">
              {importing ? 'Working...' : 'Import CSV/XLSX'}
              <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="sr-only" disabled={importing} onChange={handleImport} />
            </label>
            <Button
              variant={adding ? 'secondary' : 'primary'}
              onClick={() => {
                setAdding((value) => !value);
                setEditingId(null);
              }}
            >
              {adding ? 'Cancel' : 'Add location'}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard compact label="Total locations" value={locations.length} />
        <StatCard compact label="Active on map" value={activeCount} />
        <StatCard compact label="Hidden" value={hiddenCount} />
        <StatCard compact label="Geocoded" value={geocodedCount} />
      </div>

      {importResult && (
        <Alert tone="success">
          Import complete: {importResult.created} created, {importResult.updated} updated, {importResult.geocoded} geocoded.
        </Alert>
      )}
      <Alert tone="danger">{error}</Alert>

      {adding && (
        <Card title="Add location">
          <LocationForm initial={EMPTY_FORM} submitLabel="Add location" busy={isPending} onSubmit={handleCreate} onCancel={() => setAdding(false)} />
        </Card>
      )}

      {locations.length === 0 ? (
        <EmptyState
          title="No locations yet"
          description="Add one manually or import an Excel/CSV file. Active locations with coordinates appear on the public map."
        />
      ) : (
        <Card flush>
          <div className="border-b px-5 py-4">
            <Toolbar>
              <Field
                label="Search locations"
                labelHidden
                type="search"
                className="w-full sm:w-72"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search business, city, state, phone"
              />
              <Field as="select"
                label="Show"
                labelHidden
                className="w-full sm:w-44"
                value={visibilityFilter}
                onChange={(event) => setVisibilityFilter(event.target.value as typeof visibilityFilter)}
              >
                <option value="ALL">All rows</option>
                <option value="ACTIVE">Active only</option>
                <option value="HIDDEN">Hidden only</option>
                <option value="UNPINNED">Missing coords</option>
              </Field>
              <p className="self-center text-sm text-muted sm:ml-auto" role="status">
                {visibleLocations.length} shown of {locations.length}
              </p>
            </Toolbar>
          </div>
          <Table
            stack
            caption="Agent locations"
            columns={[{ label: 'Business' }, { label: 'Location' }, { label: 'Coordinates', className: FROM_LG }, { label: 'Map status' }, { label: 'Actions', className: 'text-right' }]}
          >
            {visibleLocations.length === 0 && <tr><td colSpan={5} className="empty-note">No locations match the current filters.</td></tr>}
            {visibleLocations.map((location) =>
              editingId === location.id ? (
                <tr key={location.id} className="row-panel">
                  <td colSpan={5}>
                    <LocationForm
                      initial={{
                        businessName: location.businessName,
                        addressLine: location.addressLine ?? '',
                        city: location.city,
                        state: location.state,
                        zip: location.zip ?? '',
                        country: location.country ?? 'USA',
                        publicPhone: location.publicPhone ?? '',
                        active: location.active,
                      }}
                      submitLabel="Save changes"
                      busy={isPending}
                      onSubmit={(data) => handleUpdate(location.id, data)}
                      onCancel={() => setEditingId(null)}
                    />
                  </td>
                </tr>
              ) : (
                <tr key={location.id}>
                  <td>
                    <div className="cell-title">{location.businessName}</div>
                    {location.publicPhone && <div className="cell-sub">{location.publicPhone}</div>}
                  </td>
                  <td>
                    <div>{location.addressLine || 'Not set'}</div>
                    <div className="cell-sub">{[location.city, location.state, location.zip].filter(Boolean).join(', ')}</div>
                  </td>
                  <td className={`${FROM_LG} whitespace-nowrap`}>
                    {location.latitude != null && location.longitude != null ? (
                      <span className="text-sm tabular-nums text-muted">{location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}</span>
                    ) : (
                      <Badge tone="warning">Needs geocode</Badge>
                    )}
                  </td>
                  <td className="whitespace-nowrap">
                    <Switch
                      checked={location.active}
                      disabled={isPending}
                      onChange={(checked) => toggleActive(location.id, checked)}
                      label={location.active ? 'Active' : 'Hidden'}
                    />
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <div className="row-actions">
                      <Button variant="secondary" size="sm" onClick={() => { setEditingId(location.id); setAdding(false); }}>Edit</Button>
                      <Button variant="quiet" size="sm" destructive onClick={() => remove(location.id)} disabled={isPending}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ),
            )}
          </Table>
          <p className="card-foot">
            Active, geocoded rows appear on the public map. Import columns: Business Name, City, State are required; Address, ZIP, Phone, Country, and ID are optional.
          </p>
        </Card>
      )}
    </div>
  );
}
