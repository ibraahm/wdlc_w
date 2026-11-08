import { PageHero, Section, SectionHeading, Checklist, Callout, Card, EffectiveDate, CtaBand, ButtonOnDark } from '@/components/ui';
import ProofBar from '@/components/ProofBar';
import BlockRenderer from '@/components/BlockRenderer';
import { getCmsPage, cmsMetadata } from '@/lib/cms';
import { company, activeJurisdictionCount, NMLS_RECORD_URL } from '@/lib/site';

export async function generateMetadata() {
  const page = await getCmsPage('compliance');
  return cmsMetadata(page, {
    title: 'Compliance, Trust & Safety | World Direct Link',
    description: `How World Direct Link meets its federal and state obligations and protects customers and their transfers: a risk-based BSA/AML program, state licenses (NMLS ${company.nmls}), fraud awareness, complaints and privacy - all in one place.`,
  });
}

// The single hub for everything a customer, bank, partner or regulator checks
// before trusting a money transmitter. Facts only - each card leads to the full
// page. (The former /trust page was folded in here and now redirects.)
const LINKS: { title: string; href: string; body: string }[] = [
  { title: 'Licenses & disclosures', href: '/licenses', body: `Our money transmitter licenses in ${activeJurisdictionCount} U.S. jurisdictions, with license numbers and state regulator contacts.` },
  { title: 'Fraud & consumer scams', href: '/compliance/fraud', body: 'Common scams to watch for, and what to do if someone asks you to send money.' },
  { title: 'Report or file a complaint', href: '/compliance/report', body: 'One intake for fraud, suspicious activity, transaction issues, refunds and agent conduct.' },
  { title: 'Law enforcement requests', href: '/compliance/law-enforcement', body: 'How authorities can submit records requests, subpoenas and warrants.' },
  { title: 'Compliance resources', href: '/compliance/resources', body: 'References for customers, agents and partners.' },
  { title: 'Agent regulatory notices', href: '/agents/resources#notices', body: 'Posting requirements and compliance updates for authorized delegates.' },
  { title: 'Check on a transfer', href: '/services/track', body: 'Ask about the status of a transfer you have sent.' },
  { title: 'Privacy', href: '/privacy', body: 'What information we collect, why, and how it is protected.' },
  { title: 'Accessibility', href: '/accessibility', body: 'Our commitment to a website everyone can use.' },
];

export default async function CompliancePage() {
  const cmsPage = await getCmsPage('compliance');
  const cmsBlocks = Array.isArray(cmsPage?.blocks) && cmsPage.blocks.length > 0 ? cmsPage.blocks as {type:string;data:Record<string,unknown>}[] : null;
  if (cmsBlocks) return <BlockRenderer blocks={cmsBlocks} />;

  return (
    <>
      <PageHero
        eyebrow="Compliance"
        title="Compliance, Trust & Safety"
        subtitle="How we meet our federal and state obligations, and how we protect customers and the money they send to their families."
      />
      <ProofBar />

      <Section>
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="max-w-3xl space-y-6">
            <EffectiveDate path="/compliance" />
            <p className="text-lg text-gray-700 leading-relaxed">
              {company.legalName} maintains a comprehensive, risk-based compliance program designed
              to prevent the misuse of our services for money laundering, terrorist financing, or other
              illegal activity. Our program is approved by our Board of Directors, administered by our
              designated BSA/AML Compliance Officer, and reviewed independently on a regular basis.
            </p>
            <p className="text-lg text-gray-700 leading-relaxed">
              Every transfer is sent through an authorized agent under our license and paid out through
              established partners in the destination country. Anyone can confirm our licenses on the{' '}
              <a href={NMLS_RECORD_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">
                NMLS Consumer Access
              </a>{' '}
              website.
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4e9ef] bg-white p-6">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-[#C9A84C]">How we protect transfers</p>
            <Checklist
              items={[
                `Licensed in ${activeJurisdictionCount} U.S. jurisdictions and registered with FinCEN`,
                'Sanctions screening on every transaction, for sender and recipient',
                'Agents vetted, trained and monitored under our compliance program',
                'Records kept as federal and state law require',
              ]}
            />
          </div>
        </div>
      </Section>

      <Section muted>
        <SectionHeading title="Our program covers" />
        <Checklist
          items={[
            'Bank Secrecy Act (BSA) and Anti-Money Laundering (AML) policies',
            'USA PATRIOT Act obligations and Customer Identification',
            'OFAC sanctions screening on every transaction (sender and recipient)',
            'Currency Transaction Reports (CTRs) and Suspicious Activity Reports (SARs)',
            'Agent due diligence, training, and ongoing monitoring',
            'Five-year recordkeeping and regulatory cooperation',
          ]}
        />
        <div className="mt-8 max-w-3xl">
          <Callout variant="info">
            Every transaction is screened against OFAC&apos;s SDN and related lists, regardless of amount.
          </Callout>
        </div>
      </Section>

      <Section>
        <SectionHeading title="Everything in one place" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {LINKS.map((l) => (
            <Card key={l.href} title={l.title} href={l.href}>{l.body}</Card>
          ))}
        </div>
      </Section>

      <CtaBand heading="Questions about a transfer?" subtext="Our customer support team can help, and our complaint process is open to everyone.">
        <ButtonOnDark href="/support/contact">Contact us</ButtonOnDark>
        <ButtonOnDark href="/compliance/report">Report a problem</ButtonOnDark>
      </CtaBand>
    </>
  );
}
