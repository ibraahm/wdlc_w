import { PageHero, Section, SectionHeading, ButtonPrimary, ButtonSecondary } from '@/components/ui';
import { getCmsPage, cmsMetadata } from '@/lib/cms';
import {
  company,
  licenses,
  regulators,
  stateDisclosures,
  licenseDisclosureGeneral,
  activeJurisdictionCount,
  policyEffectiveDate,
} from '@/lib/site';

// Verification + regulator links (researched, canonical URLs).
const NMLS_RECORD_URL = `https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/${company.nmls}`;
const FINCEN_MSB_URL = 'https://msb.fincen.gov/';

// Effective date is maintained centrally in site.ts (policyDates['/licenses']).
const LAST_UPDATED = policyEffectiveDate('/licenses') ?? '';

export async function generateMetadata() {
  const page = await getCmsPage('licenses');
  return cmsMetadata(page, {
    title: 'Licenses & Regulatory Disclosures | World Direct Link',
    description:
      'World Direct Link is a FinCEN-registered Money Services Business and a state-licensed money transmitter (NMLS ID 1119263). View our licenses by state, regulator contacts, and required consumer disclosures.',
  });
}

const slug = (state: string) => state.toLowerCase().replace(/[^a-z]+/g, '-');

// Regulator contacts are stored as "phone · website"; render each part as a
// link where it is one (a bare label such as "ndfid (state portal)" stays text).
function RegulatorContact({ contact }: { contact?: string }) {
  if (!contact) return <span className="text-gray-400">-</span>;
  return (
    <span className="flex flex-col gap-0.5">
      {contact.split(' · ').map((part) => {
        const p = part.trim();
        if (/^[\d()+\-.\s]{7,}$/.test(p)) {
          return <a key={p} href={`tel:${p.replace(/[^\d+]/g, '')}`} className="hover:text-primary">{p}</a>;
        }
        if (/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(p)) {
          return <a key={p} href={`https://${p}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{p}</a>;
        }
        return <span key={p}>{p}</span>;
      })}
    </span>
  );
}

export default async function LicensesPage() {
  const regulatorMap = new Map(regulators.map((r) => [r.state, r.contact]));
  const rows = [...licenses].sort((a, b) => a.state.localeCompare(b.state));
  const home = licenses.find((l) => l.licenseType?.includes('home state'));
  const homeYear = home?.since?.match(/\d{4}/)?.[0];
  const noticeStates = rows.filter((r) => stateDisclosures[r.state]).map((r) => r.state);

  // Organization structured data so the licensing identity is machine-readable.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FinancialService',
    name: company.legalName,
    url: 'https://worlddirectlink.com',
    telephone: company.tollFree,
    foundingDate: '1999-11-02',
    areaServed: 'US',
    identifier: { '@type': 'PropertyValue', propertyID: 'NMLS', value: company.nmls },
    sameAs: [NMLS_RECORD_URL, FINCEN_MSB_URL],
  };

  const facts = [
    { label: 'NMLS ID', value: company.nmls },
    { label: 'FinCEN', value: 'Registered MSB' },
    { label: 'Licensed in', value: `${activeJurisdictionCount} jurisdictions` },
    ...(home ? [{ label: 'Home state', value: `${home.state}${homeYear ? ` · since ${homeYear}` : ''}` }] : []),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <PageHero
        eyebrow="Regulatory information"
        title="Licenses & Regulatory Disclosures"
        subtitle={`${company.legalName} is a state-licensed money transmitter and FinCEN-registered Money Services Business.`}
      />

      {/* At a glance + verification */}
      <Section>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 md:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="bg-white px-5 py-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-gray-500">{f.label}</dt>
              <dd className="mt-1 text-lg font-semibold text-gray-900">{f.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <p className="max-w-2xl text-gray-700 leading-relaxed">
            Our licenses can be verified directly with the regulators. License details are current as of publication;
            NMLS Consumer Access always shows the latest status.
          </p>
          <div className="flex shrink-0 flex-wrap gap-3">
            <ButtonPrimary href={NMLS_RECORD_URL} external>Verify on NMLS</ButtonPrimary>
            <ButtonSecondary href={FINCEN_MSB_URL} external>FinCEN MSB registry</ButtonSecondary>
          </div>
        </div>
      </Section>

      {/* State licenses */}
      <Section muted>
        <SectionHeading title="State licenses" />

        {/* Phones: one card per state (same data as the table). */}
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white md:hidden">
          {rows.map((r) => (
            <li key={r.state} className="px-4 py-4 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-gray-900">{r.state}</span>
                <span className="inline-flex items-center gap-1.5 text-gray-800">
                  <span className={`h-2 w-2 rounded-full ${(r.status ?? 'Active') === 'Active' ? 'bg-green-600' : 'bg-gray-400'}`} />
                  {r.status ?? 'Active'}
                </span>
              </div>
              {r.licenseType && <p className="mt-0.5 text-xs text-gray-500">{r.licenseType}{r.since ? `, licensed ${r.since}` : ''}</p>}
              <p className="mt-2 text-gray-500">License <span className="font-mono text-[13px] text-gray-800">{r.number}</span></p>
              <div className="mt-1 text-gray-700"><RegulatorContact contact={regulatorMap.get(r.state)} /></div>
              {stateDisclosures[r.state] && (
                <a href={`#notice-${slug(r.state)}`} className="mt-2 inline-block text-xs font-semibold text-primary hover:underline">Consumer notice ↓</a>
              )}
            </li>
          ))}
        </ul>

        <div className="hidden overflow-x-auto rounded-xl border border-gray-200 bg-white md:block">
          <table className="min-w-full text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">State</th>
                <th scope="col" className="px-5 py-3 font-semibold">License number</th>
                <th scope="col" className="px-5 py-3 font-semibold">State regulator</th>
                <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                <th scope="col" className="px-5 py-3 font-semibold"><span className="sr-only">Consumer notice</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((r) => (
                <tr key={r.state} className="align-top">
                  <th scope="row" className="px-5 py-3 text-left font-semibold text-gray-900">
                    {r.state}
                    {r.licenseType && <span className="mt-0.5 block text-xs font-normal text-gray-500">{r.licenseType}{r.since ? `, licensed ${r.since}` : ''}</span>}
                  </th>
                  <td className="px-5 py-3 font-mono text-[13px] text-gray-800">{r.number}</td>
                  <td className="px-5 py-3 text-gray-700"><RegulatorContact contact={regulatorMap.get(r.state)} /></td>
                  <td className="px-5 py-3">
                    <span className="inline-flex items-center gap-1.5 text-gray-800">
                      <span className={`h-2 w-2 rounded-full ${(r.status ?? 'Active') === 'Active' ? 'bg-green-600' : 'bg-gray-400'}`} />
                      {r.status ?? 'Active'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    {stateDisclosures[r.state] && (
                      <a href={`#notice-${slug(r.state)}`} className="text-xs font-semibold text-primary hover:underline">Consumer notice ↓</a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Below the list on purpose: the disclosure refers to "the states listed above". */}
        <p className="mt-6 max-w-4xl text-sm leading-relaxed text-gray-700">{licenseDisclosureGeneral}</p>
      </Section>

      {/* State-required consumer notices - shown in full, verbatim */}
      <Section>
        <div id="notices" className="scroll-mt-28" />
        <SectionHeading
          title="State-required consumer notices"
          subtitle={`${noticeStates.length} states require us to publish a specific notice. If you live in one of them, please read yours.`}
        />
        <nav aria-label="Jump to a state notice" className="mb-8 flex flex-wrap gap-2">
          {noticeStates.map((s) => (
            <a key={s} href={`#notice-${slug(s)}`} className="rounded-full border border-gray-200 bg-white px-3 py-1 text-sm text-gray-700 hover:border-primary hover:text-primary">
              {s}
            </a>
          ))}
        </nav>
        <div className="grid gap-4 md:grid-cols-2">
          {noticeStates.map((s) => (
            <article key={s} id={`notice-${slug(s)}`} className="scroll-mt-28 rounded-xl border border-gray-200 bg-white p-5">
              <h3 className="text-base font-semibold text-gray-900">{s}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-700">{stateDisclosures[s]}</p>
            </article>
          ))}
        </div>
      </Section>

      {/* Consumer protection: rights + fraud */}
      <Section muted>
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <SectionHeading title="Your rights & complaints" />
            <p className="text-gray-700 leading-relaxed">
              International money transfers are protected by the Remittance Transfer Rule (Regulation E), enforced by
              the Consumer Financial Protection Bureau (CFPB): up-front disclosures, a window to cancel, and help if
              something goes wrong. Your rights and the steps to escalate a complaint to the CFPB or your state
              regulator are on one page.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <ButtonPrimary href="/compliance/report#your-rights">Your rights &amp; complaints</ButtonPrimary>
              <ButtonSecondary href="/support/contact">Contact support</ButtonSecondary>
            </div>
          </div>
          <div>
            <SectionHeading title="Protect yourself from fraud" />
            <p className="text-gray-700 leading-relaxed">
              A money transfer is like cash - once funds are picked up, they usually cannot be recovered. Never send
              money to someone you haven&rsquo;t met in person, or to claim a prize, loan, job, or unexpected refund.
              If you believe you are the target of a scam, stop and call us immediately at{' '}
              <a href={`tel:${company.tollFree}`} className="font-semibold text-gray-900">{company.tollFree}</a>.
            </p>
          </div>
        </div>
        <p className="mt-10 text-sm text-gray-500">Last updated: {LAST_UPDATED}.</p>
      </Section>
    </>
  );
}
