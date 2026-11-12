'use client';

import { useState, useTransition } from 'react';
import { saveSettingsAction } from '@/features/settings/actions';
import { ANNOUNCEMENT_KEYS } from '@/features/settings/keys';

export type AnnouncementConfig = {
  enabled: boolean;
  placement: 'bar' | 'popup' | 'both';
  variant: 'info' | 'warning' | 'alert';
  title: string;
  message: string;
  imageUrl: string;
  link: string;
  linkLabel: string;
};

const DEFAULTS: AnnouncementConfig = {
  enabled: false,
  placement: 'bar',
  variant: 'info',
  title: '',
  message: '',
  imageUrl: '',
  link: '',
  linkLabel: '',
};

const MAX = 3;
const MAX_IMAGE_BYTES = 1_500_000; // ~1.5 MB - stored inline
const inputCls = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary';

function accentFor(v: AnnouncementConfig['variant']) {
  return v === 'warning' ? '#c8960c' : v === 'alert' ? '#8f1d1d' : '#152d50';
}

// One announcement's fields.
function AnnouncementCard({
  index,
  cfg,
  onChange,
  onRemove,
}: {
  index: number;
  cfg: AnnouncementConfig;
  onChange: (next: AnnouncementConfig) => void;
  onRemove: () => void;
}) {
  const [error, setError] = useState('');
  const set = <K extends keyof AnnouncementConfig>(k: K, v: AnnouncementConfig[K]) => onChange({ ...cfg, [k]: v });

  function onImageFile(file: File) {
    setError('');
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Image is too large (max ~1.5 MB). Use a smaller image or paste a hosted URL instead.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => set('imageUrl', reader.result as string);
    reader.readAsDataURL(file);
  }

  return (
    <div className="rounded-lg border border-gray-200 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wide text-gray-400">Announcement {index + 1}</span>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input type="checkbox" checked={cfg.enabled} onChange={(e) => set('enabled', e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-primary" />
            {cfg.enabled ? 'Live' : 'Off'}
          </label>
        </div>
        <button type="button" onClick={onRemove} className="text-xs font-semibold text-red-600 hover:underline">Remove</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700">Show as</span>
          <select value={cfg.placement} onChange={(e) => set('placement', e.target.value as AnnouncementConfig['placement'])} className={inputCls}>
            <option value="bar">Top bar</option>
            <option value="popup">Popup</option>
            <option value="both">Both</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700">Style</span>
          <select value={cfg.variant} onChange={(e) => set('variant', e.target.value as AnnouncementConfig['variant'])} className={inputCls}>
            <option value="info">Info (navy)</option>
            <option value="warning">Warning (gold)</option>
            <option value="alert">Alert (red)</option>
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-gray-700">Title (optional)</span>
        <input value={cfg.title} onChange={(e) => set('title', e.target.value)} placeholder="Service update" maxLength={120} className={inputCls} />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-medium text-gray-700">Message *</span>
        <textarea value={cfg.message} onChange={(e) => set('message', e.target.value)} rows={3} placeholder="We have temporarily paused sending to [country] until further notice." className={inputCls} />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700">Link URL (optional)</span>
          <input value={cfg.link} onChange={(e) => set('link', e.target.value)} placeholder="https://..." className={inputCls} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700">Link label (optional)</span>
          <input value={cfg.linkLabel} onChange={(e) => set('linkLabel', e.target.value)} placeholder="Learn more" className={inputCls} />
        </label>
      </div>

      <div className="space-y-2">
        <span className="block text-xs font-medium text-gray-700">Image (optional)</span>
        <div className="flex flex-wrap items-center gap-3">
          {cfg.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cfg.imageUrl} alt="" className="h-12 w-12 rounded object-cover border border-gray-200" />
          )}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => { const f = e.target.files?.[0]; if (f) onImageFile(f); }} className="text-sm" />
          {cfg.imageUrl && <button type="button" onClick={() => set('imageUrl', '')} className="text-xs text-red-700 hover:underline">Remove image</button>}
        </div>
        <input value={cfg.imageUrl.startsWith('data:') ? '' : cfg.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} placeholder="...or paste a hosted image URL (https://...)" className={inputCls} />
        {error && <p className="text-red-500 text-xs">{error}</p>}
      </div>

      {/* Live preview */}
      <div>
        <span className="mb-1 block text-xs font-medium text-gray-700">Preview</span>
        <div className="rounded-lg border border-gray-200 overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2 text-sm text-white" style={{ background: accentFor(cfg.variant) }}>
            {cfg.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cfg.imageUrl} alt="" className="h-5 w-5 rounded object-cover" />
            )}
            <span className={cfg.variant === 'warning' ? 'text-[#20160a]' : ''}>
              {cfg.title && <strong>{cfg.title} </strong>}
              {cfg.message || 'Your announcement message will appear here.'}
              {cfg.link && <span className="underline ml-2">{cfg.linkLabel || 'Learn more'}</span>}
            </span>
          </div>
        </div>
      </div>

      {!cfg.message && cfg.enabled && <p className="text-amber-600 text-xs">Add a message before it will show.</p>}
    </div>
  );
}

export default function AnnouncementSettings({ initial }: { initial: Partial<AnnouncementConfig>[] | null }) {
  const [list, setList] = useState<AnnouncementConfig[]>(
    initial && initial.length ? initial.map((a) => ({ ...DEFAULTS, ...a })) : [{ ...DEFAULTS }],
  );
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function update(i: number, next: AnnouncementConfig) {
    setList((l) => l.map((a, j) => (j === i ? next : a)));
    setSaved(false);
  }
  function remove(i: number) {
    setList((l) => (l.length > 1 ? l.filter((_, j) => j !== i) : l));
    setSaved(false);
  }
  function add() {
    setList((l) => (l.length < MAX ? [...l, { ...DEFAULTS }] : l));
    setSaved(false);
  }

  function handleSave() {
    setError('');
    setSaved(false);
    startTransition(async () => {
      // Save the array to the new key. (The public site reads `announcements`
      // first, falling back to the legacy single `announcement`.)
      const res = await saveSettingsAction([{ key: ANNOUNCEMENT_KEYS.list, value: list }]);
      if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 2500); }
      else setError(res.error ?? 'Save failed');
    });
  }

  const liveCount = list.filter((a) => a.enabled && a.message.trim()).length;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
      <div>
        <h2 className="font-semibold text-gray-900 text-sm">Announcement banners</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Up to {MAX} notices can be live at once ({liveCount} live now). Bars stack at the top of the public
          site; at most one popup shows. Each visitor can dismiss them for their session.
        </p>
      </div>

      <div className="space-y-4">
        {list.map((cfg, i) => (
          <AnnouncementCard key={i} index={i} cfg={cfg} onChange={(next) => update(i, next)} onRemove={() => remove(i)} />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {list.length < MAX && (
          <button type="button" onClick={add} className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
            + Add announcement
          </button>
        )}
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors disabled:opacity-50 ${saved ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-primary text-white hover:bg-blue-700'}`}
        >
          {isPending ? 'Saving...' : saved ? 'Saved!' : 'Save announcements'}
        </button>
        {error && <p className="text-red-500 text-xs">{error}</p>}
      </div>
    </div>
  );
}
