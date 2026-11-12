import { routes } from '@/lib/routes';
import {
  PageHero,
  Section,
  Container,
  SectionHeading,
  Card,
  Callout,
  CtaBand,
  ButtonPrimary,
} from '@/components/ui';
import { getCmsPage, cmsMetadata } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';

// Payout methods - formerly /services/cash-pickup, /bank-deposit and
// /mobile-wallet (now redirected to these anchors). Copy and notes carried
// over verbatim; the cash-pickup note is the recipient-may-receive-less
// disclosure language and must stay as written.
const PAYOUT_METHODS = [
  {
    id: 'cash-pickup',
    title: 'Cash Pickup',
    body: "Your recipient can collect funds in U.S. dollars at a participating payout location in our correspondent network. They'll need a valid ID and the transaction reference details you provide at the time of sending.",
    note: "Recipients may receive less due to fees charged by the recipient's bank and foreign taxes, as disclosed on your receipt.",
  },
  {
    id: 'bank-deposit',
    title: 'Bank Deposit',
    body: "Where available through our correspondent network, funds can be delivered directly to a recipient's bank account. Provide the recipient's account details at the time of sending, and our agent will confirm availability for the destination.",
    note: 'Deposit availability and timing depend on the destination and receiving institution.',
  },
  {
    id: 'mobile-wallet',
    title: 'Mobile Wallet Payout',
    body: "In selected destinations, recipients can receive funds to a supported mobile wallet through our correspondent network. Ask your World Direct Link agent whether mobile wallet payout is available for your recipient's location.",
    note: 'Sending is always completed in person at an authorized delegate. Mobile wallet refers to the recipient\'s payout option only.',
  },
];

export async function generateMetadata() {
  const page = await getCmsPage('services');
  return cmsMetadata(page, {
    title: 'Our Services | World Direct Link',
    description: 'World Direct Link makes it simple to support family abroad. Choose the payout method that works best for your recipient: cash pickup, bank deposit, or mobile wallet.',
  });
}

export default async function ServicesPage() {
  const cmsPage = await getCmsPage('services');
  const cmsBlocks = Array.isArray(cmsPage?.blocks) && cmsPage.blocks.length > 0 ? cmsPage.blocks as {type:string;data:Record<string,unknown>}[] : null;
  return (
    <>
      {cmsBlocks ? <BlockRenderer blocks={cmsBlocks} /> : (
        <>
      <PageHero
        eyebrow="Services"
        title="Our Services"
        subtitle="Cash pickup, bank deposit, and mobile wallet payout."
      />

      <Section>
        <Container>
          <p className="max-w-3xl text-lg text-gray-700">
            World Direct Link makes it simple to support family abroad. All transfers are
            initiated in person at an authorized World Direct Link agent and delivered in U.S. dollars
            through our correspondent network. Choose the payout method that works best for
            your recipient.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <Card title="Send Money" href={routes.sendMoney.path}>
              Start a transfer in person at any authorized World Direct Link agent - see what to bring and where we send.
            </Card>
            <Card title="Find an Agent" href={routes.findAgent.path}>
              Locate an authorized World Direct Link agent near you.
            </Card>
          </div>
        </Container>
      </Section>

      <Section muted>
        <Container>
          <div id="payout-methods" className="scroll-mt-28" />
          <SectionHeading title="Payout methods" subtitle="How your recipient can receive the money. Availability depends on the destination - each country page lists its options." />
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {PAYOUT_METHODS.map((m) => (
              <div key={m.id} id={m.id} className="scroll-mt-28 rounded-2xl border border-gray-200 bg-white p-6">
                <h3 className="text-lg font-semibold text-gray-900">{m.title}</h3>
                <p className="mt-3 text-gray-700">{m.body}</p>
                <div className="mt-4">
                  <Callout variant="info">{m.note}</Callout>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <SectionHeading
            title="Already sent a transfer?"
            subtitle="Check the status of a transfer you've already started."
          />
          <div className="mt-6 max-w-md">
            <Card title="Check on a Transfer" href={routes.track.path}>
              How to get an update on a transfer you have already sent.
            </Card>
          </div>
        </Container>
      </Section>

      <CtaBand heading="Find an agent to get started">
        <ButtonPrimary href={routes.findAgent.path}>Find an Agent</ButtonPrimary>
      </CtaBand>
        </>
      )}
    </>
  );
}
