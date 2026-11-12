import { routes, absoluteUrl } from '@/lib/routes';
import type { Metadata } from 'next';
import { PageHero, Section, SectionHeading, Card, Checklist, CtaBand, ButtonPrimary } from '@/components/ui';
import ProofBar from '@/components/ProofBar';
import { company, activeJurisdictionCount, NMLS_RECORD_URL } from '@/lib/site';
import { jsonLdScript } from '@/lib/locations-seo';
import { breadcrumbJsonLd } from '@/lib/seo-schema';
import { notFound } from 'next/navigation';
import { getFeatures } from '@/lib/site-features';

// One place that links everything a customer, bank or partner checks before
// trusting a money transmitter. Facts only - each card leads to the full page.
export const metadata: Metadata = {
  title: 'Trust & Safety | World Direct Link',
  description: `How World Direct Link protects customers and their transfers: state licenses (NMLS ${company.nmls}), compliance program, fraud awareness, complaints and privacy - all in one place.`,
  alternates: { canonical: absoluteUrl(routes.trust.path) },
};

const LINKS: { title: string; href: string; body: string }[] = [
  { title: 'Licenses & disclosures', href: routes.licenses.path, body: `Our money transmitter licenses in ${activeJurisdictionCount} U.S. jurisdictions, with license numbers and state regulator contacts.` },
  { title: 'Compliance program', href: routes.compliance.path, body: 'How we meet our federal and state anti-money-laundering and sanctions obligations.' },
  { title: 'Fraud & consumer scams', href: routes.fraud.path, body: 'Common scams to watch for, and what to do if someone asks you to send money.' },
  { title: 'Report a problem or complaint', href: routes.report.path, body: 'Tell us about a problem with a transfer or an agent, and how complaints are handled.' },
  { title: 'Check on a transfer', href: routes.track.path, body: 'Ask about the status of a transfer you have sent.' },
  { title: 'Privacy', href: routes.privacy.path, body: 'What information we collect, why, and how it is protected.' },
  { title: 'Law enforcement requests', href: routes.lawEnforcement.path, body: 'How authorities can submit legal process to World Direct Link.' },
  { title: 'Accessibility', href: routes.accessibility.path, body: 'Our commitment to a website everyone can use.' },
];

export default async function TrustPage() {
  if (!(await getFeatures())[routes.trust.feature]) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd([
        { name: 'Home', path: routes.home.path },
        { name: 'Trust & Safety', path: routes.trust.path },
      ])) }} />
      <PageHero
        eyebrow="Trust & Safety"
        title="Trust & Safety"
        subtitle="How we protect our customers and the money they send to their families."
      />
      <ProofBar />

      <Section>
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5 text-lg text-gray-700 leading-relaxed" style={{ maxWidth: '62ch' }}>
            <p>
              {company.legalName} is a state-licensed money transmitter and FinCEN-registered Money
              Services Business. Every transfer is sent through an authorized agent under our license and
              paid out through established partners in the destination country.
            </p>
            <p>
              Anyone can confirm our licenses on the{' '}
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
        <SectionHeading title="Everything in one place" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {LINKS.map((l) => (
            <Card key={l.href} title={l.title} href={l.href}>{l.body}</Card>
          ))}
        </div>
      </Section>

      <Section>
        <SectionHeading title="Staying safe when you send" />
        <div style={{ maxWidth: '760px' }}>
          <Checklist
            items={[
              'Only send money to people you know and have met in person.',
              'A real prize, loan or job never asks you to pay first.',
              'Be careful if someone pressures you to send money quickly or to keep it secret.',
              'Double-check your recipient’s full name, phone number and country before you send.',
              <>If you think you sent money to a scammer, call us right away at{' '}
                <a href={`tel:${company.tollFree}`} className="font-semibold text-primary underline">{company.tollFree}</a>.</>,
            ]}
          />
        </div>
      </Section>

      <CtaBand heading="Questions about a transfer?" subtext="Our customer support team can help, and our complaint process is open to everyone.">
        <ButtonPrimary href={routes.contact.path}>Contact us</ButtonPrimary>
        <ButtonPrimary href={routes.report.path}>Report a problem</ButtonPrimary>
      </CtaBand>
    </>
  );
}
