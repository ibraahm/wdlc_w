import { company, activeJurisdictionCount, NMLS_RECORD_URL } from '@/lib/site';
import { getFeatures } from '@/lib/site-features';

// The same verifiable facts, worded the same way, on every key page. Every
// item comes from site.ts (the license list drives the count), so it can't
// drift. Switched on/off in admin; `home` uses its own switch.
export default async function ProofBar({ home = false }: { home?: boolean }) {
  const f = await getFeatures();
  if (!f['feature.proofBar'] || (home && !f['feature.proofBarHome'])) return null;
  const items = [
    'Licensed money transmitter',
    `NMLS #${company.nmls}`,
    `Licensed in ${activeJurisdictionCount} U.S. jurisdictions`,
    company.tagline,
  ];
  return (
    <div className="proof-bar" role="note" aria-label="About World Direct Link">
      <div className="shell">
        {items.map((t) => <span key={t}>{t}</span>)}
        <a href={NMLS_RECORD_URL} target="_blank" rel="noopener noreferrer">Verify on NMLS</a>
      </div>
    </div>
  );
}
