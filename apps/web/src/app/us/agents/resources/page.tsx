import { routes } from '@/lib/routes';
import { Section, PageHero, SectionHeading, Card, Callout, ButtonPrimary, Checklist } from '@/components/ui';
import { company } from '@/lib/site';
import { getCmsPage, cmsMetadata } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';

export async function generateMetadata() {
  const page = await getCmsPage('agents/resources');
  return cmsMetadata(page, {
    path: routes.agentResources.path,
    title: 'Agent Resources | World Direct Link',
    description: 'Tools and documents World Direct Link authorized delegates need to stay compliant and serve customers well.',
  });
}

export default async function AgentResourcesPage() {
  const cmsPage = await getCmsPage('agents/resources');
  const cmsBlocks = Array.isArray(cmsPage?.blocks) && cmsPage.blocks.length > 0 ? cmsPage.blocks as {type:string;data:Record<string,unknown>}[] : null;
  return (
    <>
      {cmsBlocks ? <BlockRenderer blocks={cmsBlocks} /> : (
        <>
      <PageHero eyebrow="Agents & Partners" title="Agent Resources" />

      <Section>
        <p className="text-lg text-gray-700 leading-relaxed max-w-3xl">
          Authorized agents can access the tools and documents needed to stay compliant and serve
          customers well.
        </p>
      </Section>

      <Section muted>
        <div className="rounded-xl border border-gray-200 bg-white p-8 max-w-3xl">
          <h2 className="text-xl font-semibold text-gray-900">Getting your documents</h2>
          <p className="mt-2 text-gray-600 leading-relaxed">
            Compliance documents, training materials, and operational forms are provided to authorized
            agents by our compliance team. To request a document, contact compliance.
          </p>
          <div className="mt-6">
            <ButtonPrimary href={`mailto:${company.emails.compliance}`}>
              Email Compliance
            </ButtonPrimary>
          </div>
        </div>
      </Section>

      <Section>
        <SectionHeading title="What you'll find" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card title="BSA/AML Agent Compliance Program & acknowledgement forms" />
          <Card title="Training materials and annual refresher quiz" />
          <Card title="SAR Referral Form (English / Soomaali)" />
          <Card title="Recordkeeping and ID requirements quick guide" />
          <Card title="Consumer notice and signage (Agent Certificate)" />
          <Card title="Pre-payment disclosure guidance" />
          <Card title="Hiring a teller">
            New staff at your location apply through the{' '}
            <a href={routes.tellerApplication.path} className="text-primary hover:underline">teller application</a>.
            Give them your branch code.
          </Card>
          <Card title="Returned check reporting">
            Report returned checks to{' '}
            <a href={`mailto:${company.emails.returns}`} className="text-primary hover:underline">
              {company.emails.returns}
            </a>
            .
          </Card>
        </div>
      </Section>

      {/* Formerly /compliance/notices (now redirected here, to #notices). */}
      <Section muted>
        <div id="notices" className="scroll-mt-28" />
        <SectionHeading
          title="Regulatory notices for agents"
          subtitle="Posting requirements and updates for authorized World Direct Link agents. Full documents are available from our compliance team."
        />
        <div className="max-w-2xl">
          <Checklist
            items={[
              'Required consumer notice and Agent Certificate posting guidance',
              'State-specific recordkeeping and reporting notices (e.g., Arizona thresholds)',
              'Pre-payment disclosure requirements (Dodd-Frank §1073 / EFTA)',
              'Updates to OFAC screening and reporting procedures',
              'Annual training and independent review reminders',
            ]}
          />
        </div>
      </Section>

      <Section>
        <Callout variant="info">
          Compliance questions?{' '}
          <a href={`mailto:${company.emails.compliance}`} className="font-medium hover:underline">
            {company.emails.compliance}
          </a>
        </Callout>
      </Section>
        </>
      )}
    </>
  );
}
