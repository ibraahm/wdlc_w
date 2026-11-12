import { routes } from '@/lib/routes';
import {
  PageHero,
  Section,
  Container,
  Steps,
  CtaBand,
  ButtonPrimary,
} from '@/components/ui';
import { company } from '@/lib/site';
import { getCmsPage, cmsMetadata } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';

export async function generateMetadata() {
  const page = await getCmsPage('services/track');
  return cmsMetadata(page, {
    title: 'Check on Your Transfer | World Direct Link',
    description: 'How to get an update on a transfer you have already sent, and how to report a problem.',
  });
}

// There is no online tracking system: transfers are handled by the agent
// location that sent them. This page says so plainly and gives the real ways
// to get an update - it must not present a lookup form that does nothing.
export default async function TrackPage() {
  const cmsPage = await getCmsPage('services/track');
  const cmsBlocks = Array.isArray(cmsPage?.blocks) && cmsPage.blocks.length > 0 ? cmsPage.blocks as {type:string;data:Record<string,unknown>}[] : null;
  return (
    <>
      {cmsBlocks ? <BlockRenderer blocks={cmsBlocks} /> : (
        <>
      <PageHero eyebrow="Services" title="Check on Your Transfer" />

      <Section>
        <Container>
          <p className="max-w-3xl text-lg text-gray-700">
            Your transfer is handled by the World Direct Link agent location where you sent it. Keep your
            receipt - it shows your transaction number and the date the money will be available.
          </p>

          <div className="mt-10 max-w-2xl">
            <Steps
              items={[
                {
                  title: 'Ask the agent location',
                  body: 'Contact the location where you sent the transfer. Its address and phone number are on your receipt.',
                },
                {
                  title: 'Call us',
                  body: (
                    <>
                      Call <strong>{company.tollFree}</strong> with your receipt or transaction number, the date you sent
                      the money, and the recipient&apos;s name.
                    </>
                  ),
                },
                {
                  title: 'Report a problem',
                  body: (
                    <>
                      If the money didn&apos;t arrive or something is wrong, report it on our{' '}
                      <a href={`${routes.report.path}#your-rights`} className="underline font-medium">complaint page</a>. You have
                      180 days from the date the money was promised to be available.
                    </>
                  ),
                },
              ]}
            />
          </div>
        </Container>
      </Section>

      <CtaBand heading="Need help?">
        <ButtonPrimary href={routes.contact.path}>Contact Us</ButtonPrimary>
        <ButtonPrimary href={routes.report.path}>Report a Problem</ButtonPrimary>
      </CtaBand>
        </>
      )}
    </>
  );
}
