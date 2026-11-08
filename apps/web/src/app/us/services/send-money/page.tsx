import {
  PageHero,
  Section,
  Container,
  SectionHeading,
  Checklist,
  Callout,
  CtaBand,
  ButtonOnDark,
} from '@/components/ui';
import { getCmsPage, cmsMetadata } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';

export async function generateMetadata() {
  const page = await getCmsPage('services/send-money');
  return cmsMetadata(page, {
    path: '/us/services/send-money',
    title: 'Send Money | World Direct Link',
    description: 'Send money quickly and affordably at any authorized World Direct Link agent. Bring a valid photo ID and your recipient\'s details to complete the transfer in person.',
  });
}

export default async function SendMoneyPage() {
  const cmsPage = await getCmsPage('services/send-money');
  const cmsBlocks = Array.isArray(cmsPage?.blocks) && cmsPage.blocks.length > 0 ? cmsPage.blocks as {type:string;data:Record<string,unknown>}[] : null;
  return (
    <>
      {cmsBlocks ? <BlockRenderer blocks={cmsBlocks} /> : (
        <>
      <PageHero eyebrow="Services" title="Send Money" />

      <Section>
        <Container>
          <p className="max-w-3xl text-lg text-gray-700">
            Send money quickly and affordably at any authorized World Direct Link agent. Bring a valid
            government-issued photo ID and your recipient&apos;s details, and our agent will
            help you complete the transfer in person. We accept cash, cashier&apos;s check, or
            personal check (at the agent&apos;s discretion).
          </p>

          <div className="mt-10 max-w-2xl">
            <SectionHeading title="What you'll need" />
            <div className="mt-4">
              <Checklist
                items={[
                  'Valid government-issued photo ID',
                  "Recipient's full name and location/contact details",
                  'The amount you wish to send',
                ]}
              />
            </div>
          </div>

          <div className="mt-8 max-w-3xl">
            <Callout variant="info">
              Before you pay, your agent will disclose all fees and the total your recipient
              will receive.
            </Callout>
          </div>
        </Container>
      </Section>

      <CtaBand heading="Find an Agent">
        <ButtonOnDark href="/us/find-an-agent">Find an Agent</ButtonOnDark>
      </CtaBand>
        </>
      )}
    </>
  );
}
