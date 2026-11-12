import { pageTitle } from '@/lib/company';
import { notFound } from 'next/navigation';
import { PageHero, Section } from '@/components/ui';
import { getCmsForm } from '@/lib/cms';
import FormRenderer from '@/components/FormRenderer';

const CANONICAL_PAGE_FORMS = new Set([
  'agent-application',
  'contact-us',
  'complaint',
  'suspicious-activity-report',
]);

export async function generateMetadata({ params }: { params: { slug: string } }) {
  if (CANONICAL_PAGE_FORMS.has(params.slug)) {
    return {
      title: pageTitle('Not Found | World Direct Link'),
    };
  }

  const form = await getCmsForm(params.slug);
  return {
    title: pageTitle(form ? `${form.name} | World Direct Link` : 'Form | World Direct Link'),
    description: form?.description,
    // Ad-hoc CMS forms are transactional, not content: keep them out of the
    // index (they are also deliberately absent from the sitemap) so they do
    // not compete with the real pages as thin duplicates.
    robots: { index: false, follow: true },
  };
}

export default async function DynamicFormPage({ params }: { params: { slug: string } }) {
  if (CANONICAL_PAGE_FORMS.has(params.slug)) notFound();

  const form = await getCmsForm(params.slug);
  if (!form) notFound();

  return (
    <>
      <PageHero eyebrow="World Direct Link" title={form.name} subtitle={form.description} />
      <Section>
        <div className="max-w-2xl">
          <FormRenderer form={form} />
        </div>
      </Section>
    </>
  );
}
