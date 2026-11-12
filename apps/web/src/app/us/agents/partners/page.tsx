import CmsPage, { pageMetadata } from '@/components/CmsPage';
import { routes } from '@/lib/routes';
import { PageHero, Section } from '@/components/ui';

export const generateMetadata = () =>
  pageMetadata(routes.partners, {
    title: 'Partners | World Direct Link',
    description: 'World Direct Link partners - coming soon.',
  });

export default async function PartnersPage() {

  return (
    <CmsPage route={routes.partners}>
      <PageHero eyebrow="Agents & Partners" title="Partners" subtitle="Coming soon." />
      <Section>
        <div className="max-w-2xl text-center mx-auto py-12">
          <p className="text-lg text-gray-600">
            This page is coming soon. Please check back later.
          </p>
        </div>
      </Section>
    </CmsPage>
  );
}
