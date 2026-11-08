'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { AgentLocation } from '@/lib/agents';

// Leaflet comes from the installed package (imported on the client only, so
// it stays out of the server render). OpenStreetMap tiles are free.
import 'leaflet/dist/leaflet.css';
import type { Map as LeafletMap, CircleMarker } from 'leaflet';

type Leaflet = typeof import('leaflet');

// Business names and addresses come from admin data; escape them for the popup HTML.
const esc = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function fullAddress(a: AgentLocation): string {
  return [a.addressLine, a.city, a.state, a.zip].filter(Boolean).join(', ');
}

// `initialQuery` pre-fills the search (from the homepage locator's `?q=`), so a
// visitor who typed a city or ZIP on /us lands here with the list already
// filtered to it.
export default function AgentLocator({ agents, initialQuery = '' }: { agents: AgentLocation[]; initialQuery?: string }) {
  const mapEl = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const leafletRef = useRef<Leaflet | null>(null);
  const markersRef = useRef<Record<string, CircleMarker>>({});
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState(initialQuery);
  const [selected, setSelected] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return agents;
    return agents.filter((a) =>
      [a.businessName, a.city, a.state, a.zip, a.addressLine]
        .filter(Boolean)
        .some((v) => (v as string).toLowerCase().includes(q)),
    );
  }, [agents, query]);

  // Initialise the map once.
  useEffect(() => {
    let cancelled = false;
    import('leaflet')
      .then((L) => {
        if (cancelled || !mapEl.current || mapRef.current) return;
        leafletRef.current = L;
        const map = L.map(mapEl.current, { scrollWheelZoom: false }).setView([39.5, -98.35], 4);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);
        mapRef.current = map;
        setReady(true);
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // (Re)draw markers when the filtered set changes.
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!ready || !map || !L) return;

    Object.values(markersRef.current).forEach((m) => map.removeLayer(m));
    markersRef.current = {};

    const points: [number, number][] = [];
    filtered.forEach((a) => {
      // Circle markers need no image files (the default pin's PNGs don't bundle).
      const marker = L.circleMarker([a.latitude, a.longitude], {
        radius: 8, color: '#0b1f3a', weight: 2, fillColor: '#c9a84c', fillOpacity: 0.95,
      }).addTo(map);
      const addr = fullAddress(a);
      marker.bindPopup(
        `<strong>${esc(a.businessName ?? 'World Direct Link Agent')}</strong><br/>${esc(addr)}` +
          (a.publicPhone ? `<br/><a href="tel:${esc(a.publicPhone)}">${esc(a.publicPhone)}</a>` : ''),
      );
      marker.on('click', () => setSelected(a.id));
      markersRef.current[a.id] = marker;
      points.push([a.latitude, a.longitude]);
    });

    if (points.length === 1) {
      map.setView(points[0], 12);
    } else if (points.length > 1) {
      map.fitBounds(points, { padding: [40, 40] });
    }
  }, [filtered, ready]);

  // Pan to a selected agent (from the list).
  function focusAgent(a: AgentLocation) {
    setSelected(a.id);
    const map = mapRef.current;
    if (map) {
      map.setView([a.latitude, a.longitude], 14);
      const marker = markersRef.current[a.id];
      if (marker) marker.openPopup();
    }
  }

  return (
    <div className="agent-locator">
      <div className="agent-locator-list">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by city, state, ZIP, or name"
          className="agent-locator-search"
          aria-label="Search network locations"
        />
        <p className="agent-locator-count">
          {filtered.length} {filtered.length === 1 ? 'location' : 'locations'}
        </p>
        <ul className="agent-locator-items">
          {filtered.length === 0 && (
            <li className="agent-locator-empty">No network locations match your search.</li>
          )}
          {filtered.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => focusAgent(a)}
                className={`agent-locator-item${selected === a.id ? ' is-selected' : ''}`}
              >
                <span className="agent-locator-name">{a.businessName ?? 'World Direct Link Agent'}</span>
                <span className="agent-locator-addr">{fullAddress(a)}</span>
                {a.publicPhone && (
                  <span className="agent-locator-phone">{a.publicPhone}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="agent-locator-map-wrap">
        {failed ? (
          <div className="agent-locator-fallback">
            <p>The map could not be loaded. Agent locations are listed on the left.</p>
          </div>
        ) : (
          <div ref={mapEl} className="agent-locator-map" />
        )}
      </div>
    </div>
  );
}
