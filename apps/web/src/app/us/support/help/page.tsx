import { company } from '@/lib/company';
import { pageMetadata } from '@/lib/page-metadata';
import { routes } from '@/lib/routes';
import { PageHero, Section, SectionHeading, Accordion, CtaBand, ButtonPrimary } from '@/components/ui';
import Link from 'next/link';

export const metadata = pageMetadata(routes.help, {
    title: 'Help Center',
    description: 'Find answers about sending money, fees, refunds, and your consumer rights with World Direct Link.',
  });

const rights = [
  {
    title: 'Pre-payment disclosure',
    body: 'Before you pay, you\'ll receive disclosure of all fees, any applicable taxes, and the total amount your recipient will receive. Transfers are denominated and paid in U.S. dollars.',
  },
  {
    title: 'Cancellation',
    body: 'You can cancel for a full refund within 30 minutes of payment, unless the funds have already been picked up or deposited.',
  },
  {
    title: 'Error resolution',
    body: 'If you think there\'s an error, contact us within 180 days of the date funds were promised to your recipient. We\'ll investigate and respond within the timeframe required by applicable law.',
  },
  {
    title: 'Refunds',
    body: 'For returns not at our fault, the transmittal amount (excluding commissions) is refunded; if the error was ours, all funds including commissions are refunded.',
  },
];

const faqs = [
  {
    q: 'How do I send money?',
    a: 'Visit any authorized World Direct Link agent in person. Bring a valid government-issued photo ID and your recipient\'s name and contact details. Your agent will walk you through the transfer and provide a receipt with all fees and amounts disclosed upfront.',
  },
  {
    q: 'What ID do I need?',
    a: 'A valid, unexpired government-issued photo ID is required. Acceptable forms include a passport, driver\'s license, or state-issued ID card.',
  },
  {
    q: 'How do I track a transfer?',
    a: `Contact the agent location where you sent it (their details are on your receipt), or call ${company.tollFree} with your receipt. If something is wrong, you can report it on our complaint page - see Check on a Transfer for the steps.`,
  },
  {
    q: 'Why might my recipient get less than I sent?',
    a: 'Recipients may receive less due to fees charged by the recipient\'s bank or foreign taxes. All applicable fees are disclosed on your receipt at the time of sending.',
  },
  {
    q: 'How do I cancel or get a refund?',
    a: `You may cancel within 30 minutes of payment for a full refund, as long as the funds have not already been picked up. Contact the authorized delegate location where you sent the transfer or call ${company.tollFree}.`,
  },
];

export default async function HelpPage() {
  return (
    <>
      <PageHero
        eyebrow="News & Support"
        title="Help Center"
        subtitle="Find answers about sending, receiving, fees, refunds, and your consumer rights."
      />


      <Section>
        <SectionHeading title="Your rights as a sender" />
        <div className="grid gap-5 sm:grid-cols-2">
          {rights.map((r) => (
            <div key={r.title} className="card">
              <h3>{r.title}</h3>
              <p className="card-body">{r.body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section muted>
        <SectionHeading title="Frequently asked questions" />
        <div className="narrow">
          <Accordion items={faqs} />
          <p className="meta mt-6">
            Recipients may receive less than the amount sent due to fees charged by the recipient&apos;s bank and foreign taxes, as disclosed on your receipt.
          </p>
        </div>
      </Section>

      <CtaBand heading="Still need help?">
        <ButtonPrimary href={routes.contact.path}>Contact Us</ButtonPrimary>
        <Link
          href={routes.report.path}
          className="button"
        >
          Report or File a Complaint
        </Link>
      </CtaBand>
    </>
  );
}
