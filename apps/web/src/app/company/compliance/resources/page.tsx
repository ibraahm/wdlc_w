import { pageMetadata } from '@/lib/page-metadata';
import { routes } from '@/lib/routes';
import { PageHero, Section, SectionHeading } from '@/components/ui';

export const metadata = pageMetadata(routes.complianceResources, {
    title: 'Compliance Resources',
    description: 'Helpful compliance references for customers, agents, and partners of World Direct Link, Corp.',
  });

const resources = [
  { title: 'FinCEN', body: 'Financial Crimes Enforcement Network', href: 'https://www.fincen.gov' },
  { title: 'OFAC', body: 'Office of Foreign Assets Control - U.S. Department of the Treasury', href: 'https://ofac.treasury.gov' },
  { title: 'Consumer Financial Protection Bureau', body: 'Consumer financial education and complaint submission', href: 'https://www.consumerfinance.gov' },
  { title: 'NMLS Consumer Access', body: 'Verify World Direct Link licenses and registration', href: 'https://www.nmlsconsumeraccess.org' },
  { title: 'World Direct Link Help Center', body: 'Consumer disclosures and refund / error-resolution policy', href: routes.help.path },
];

export default async function ResourcesPage() {
  return (
    <>
      <PageHero
        eyebrow="Compliance"
        title="Compliance Resources"
        subtitle="Helpful references for customers, agents, and partners."
      />

      <Section>
        <SectionHeading title="External references" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {resources.map((r) => {
            const external = r.href.startsWith('http');
            return (
              <a
                key={r.title}
                href={r.href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer' : undefined}
                className="card"
              >
                <h3>{r.title}</h3>
                <p className="card-body">{r.body}</p>
              </a>
            );
          })}
        </div>
      </Section>
    </>
  );
}
