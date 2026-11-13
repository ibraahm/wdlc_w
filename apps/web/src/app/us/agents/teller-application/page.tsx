import { seoMetadata } from '@/lib/page-metadata';
import { routes } from '@/lib/routes';
import type { Metadata } from 'next';
import { PageHero, Section } from '@/components/ui';
import TellerApplicationForm from '@/components/TellerApplicationForm';

// A form for the staff of existing locations, not content: like the CMS forms
// it stays out of the index, and so out of the sitemap.
export const metadata: Metadata = {
  ...seoMetadata({
    path: routes.tellerApplication.path,
    title: 'Teller Application',
    description: 'Apply to work as a teller at an authorized World Direct Link agent branch.',
  }),
  robots: { index: false, follow: true },
};

export default function TellerApplicationPage() {
  return (
    <>
      <PageHero
        eyebrow="Agents & Partners"
        title="Teller Application"
        subtitle="For employees of an existing World Direct Link location. You will need your branch code from the location owner."
      />
      <Section>
        <div className="max-w-2xl">
          <div className="mb-8 rounded-xl border border-[#e8d9a8] bg-[#fdf8ea] p-5">
            <p className="font-bold text-ink">Want to offer World Direct Link at your business?</p>
            <p className="mt-1 text-sm text-ink/75">
              This form is only for staff of an existing location. Business owners should apply to become an agent.
            </p>
            <a href={`${routes.becomeAgent.path}#apply`} className="mt-3 inline-block font-semibold text-primary hover:underline">
              Apply to become an agent →
            </a>
          </div>
          <TellerApplicationForm />
        </div>
      </Section>
    </>
  );
}
