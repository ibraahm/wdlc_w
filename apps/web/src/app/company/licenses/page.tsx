import { formatDate } from '@/lib/format';
import { pageMetadata } from '@/lib/page-metadata';
import { routes } from '@/lib/routes';
import { stateSlug } from '@/lib/us-states';
import { PageHero, Section, SectionHeading, ButtonPrimary, ButtonSecondary } from '@/components/ui';
import { company, NMLS_RECORD_URL } from '@/lib/company';
import { licenses, regulators, stateDisclosures, licenseDisclosureGeneral, activeJurisdictionCount } from '@/lib/site';

// Verification + regulator links (researched, canonical URLs).
const FINCEN_MSB_URL = 'https://msb.fincen.gov/';

const LAST_UPDATED = formatDate(routes.licenses.effectiveDate);

export const metadata = pageMetadata(routes.licenses, {
    title: 'Licenses & Regulatory Disclosures',
    description:
      `World Direct Link is a FinCEN-registered Money Services Business and a state-licensed money transmitter (NMLS ID ${company.nmls}). View our licenses by state, regulator contacts, and required consumer disclosures.`,
  });

// Regulator contacts are stored as "phone · website"; render each part as a
// link where it is one (a bare label such as "ndfid (state portal)" stays text).
function RegulatorContact({ contact }: { contact?: string }) {
  if (!contact) return <span>-</span>;
  return (
    <span className="reg-contact">
      {contact.split(' · ').map((part) => {
        const p = part.trim();
        if (/^[\d()+\-.\s]{7,}$/.test(p)) {
          return <a key={p} href={`tel:${p.replace(/[^\d+]/g, '')}`}>{p}</a>;
        }
        if (/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(p)) {
          return <a key={p} href={`https://${p}`} target="_blank" rel="noopener noreferrer">{p}</a>;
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

  const facts = [
    { label: 'NMLS ID', value: company.nmls },
    { label: 'FinCEN', value: 'Registered MSB' },
    { label: 'Licensed in', value: `${activeJurisdictionCount} jurisdictions` },
    ...(home ? [{ label: 'Home state', value: `${home.state}${homeYear ? ` · since ${homeYear}` : ''}` }] : []),
  ];

  return (
    <>
      <PageHero
        eyebrow="Regulatory information"
        title="Licenses & Regulatory Disclosures"
        subtitle={`${company.legalName} is a state-licensed money transmitter and FinCEN-registered Money Services Business.`}
      />

      <Section>
        <dl className="fact-grid fact-grid-4">
          {facts.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <p className="copy">
            Our licenses can be verified directly with the regulators. License details are current as of publication;
            NMLS Consumer Access always shows the latest status.
          </p>
          <div className="button-row mt-0 shrink-0">
            <ButtonPrimary href={NMLS_RECORD_URL} external>Verify on NMLS</ButtonPrimary>
            <ButtonSecondary href={FINCEN_MSB_URL} external>FinCEN MSB registry</ButtonSecondary>
          </div>
        </div>
      </Section>

      <Section muted>
        <SectionHeading title="State licenses" />

        {/* Phones: one entry per state (same data as the table). */}
        <ul className="reg-list md:hidden">
          {rows.map((r) => (
            <li key={r.state}>
              <div className="reg-head">
                <span>{r.state}</span>
                <span className={`status ${(r.status ?? 'Active') === 'Active' ? 'status-active' : ''}`}>
                  {r.status ?? 'Active'}
                </span>
              </div>
              {r.licenseType && <p className="meta">{r.licenseType}{r.since ? `, licensed ${r.since}` : ''}</p>}
              <p className="meta">License <span className="reg-num text-[0.9375rem]">{r.number}</span></p>
              <div><RegulatorContact contact={regulatorMap.get(r.state)} /></div>
              {stateDisclosures[r.state] && (
                <a href={`#notice-${stateSlug(r.state)}`}>Consumer notice ↓</a>
              )}
            </li>
          ))}
        </ul>

        <table className="reg-table hidden md:table">
          <thead>
            <tr>
              <th scope="col">State</th>
              <th scope="col">License number</th>
              <th scope="col">State regulator</th>
              <th scope="col">Status</th>
              <th scope="col"><span className="sr-only">Consumer notice</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.state}>
                <th scope="row">
                  {r.state}
                  {r.licenseType && <span className="meta block font-normal">{r.licenseType}{r.since ? `, licensed ${r.since}` : ''}</span>}
                </th>
                <td className="reg-num">{r.number}</td>
                <td><RegulatorContact contact={regulatorMap.get(r.state)} /></td>
                <td>
                  <span className={`status ${(r.status ?? 'Active') === 'Active' ? 'status-active' : ''}`}>
                    <span />
                    {r.status ?? 'Active'}
                  </span>
                </td>
                <td className="whitespace-nowrap text-right">
                  {stateDisclosures[r.state] && (
                    <a href={`#notice-${stateSlug(r.state)}`}>Consumer notice ↓</a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Below the list on purpose: the disclosure refers to "the states listed above". */}
        <p className="copy mt-6 text-[0.9375rem]">{licenseDisclosureGeneral}</p>
      </Section>

      {/* State-required consumer notices - shown in full, verbatim */}
      <Section>
        <div id="notices" />
        <SectionHeading
          title="State-required consumer notices"
          subtitle={`${noticeStates.length} states require us to publish a specific notice. If you live in one of them, please read yours.`}
        />
        <nav aria-label="Jump to a state notice" className="chips mb-8">
          {noticeStates.map((s) => (
            <a key={s} href={`#notice-${stateSlug(s)}`} className="chip">
              {s}
            </a>
          ))}
        </nav>
        <div className="grid gap-4 md:grid-cols-2">
          {noticeStates.map((s) => (
            <article key={s} id={`notice-${stateSlug(s)}`} className="card notice">
              <h3>{s}</h3>
              <p className="card-body">{stateDisclosures[s]}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section muted>
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <SectionHeading title="Your rights & complaints" />
            <p className="copy">
              International money transfers are protected by the Remittance Transfer Rule (Regulation E), enforced by
              the Consumer Financial Protection Bureau (CFPB): up-front disclosures, a window to cancel, and help if
              something goes wrong. Your rights and the steps to escalate a complaint to the CFPB or your state
              regulator are on one page.
            </p>
            <div className="button-row">
              <ButtonPrimary href={`${routes.report.path}#your-rights`}>Your rights &amp; complaints</ButtonPrimary>
              <ButtonSecondary href={routes.contact.path}>Contact support</ButtonSecondary>
            </div>
          </div>
          <div>
            <SectionHeading title="Protect yourself from fraud" />
            <p className="copy">
              A money transfer is like cash - once funds are picked up, they usually cannot be recovered. Never send
              money to someone you haven&rsquo;t met in person, or to claim a prize, loan, job, or unexpected refund.
              If you believe you are the target of a scam, stop and call us immediately at{' '}
              <a href={`tel:${company.tollFree}`}>{company.tollFree}</a>.
            </p>
          </div>
        </div>
        <p className="meta mt-10">Last updated: {LAST_UPDATED}.</p>
      </Section>
    </>
  );
}
