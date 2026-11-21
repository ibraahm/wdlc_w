import { pageMetadata } from '@/lib/page-metadata';
import { routes } from '@/lib/routes';
import { PageHero, Section, SectionHeading, Callout, Accordion, Checklist, CtaBand, ButtonPrimary } from '@/components/ui';

export const metadata = pageMetadata(routes.fraud, {
    title: 'Protect Yourself from Fraud',
    description: 'Stay alert to common money-transfer scams and learn how to protect yourself when sending money with World Direct Link.',
  });

export default async function FraudPage() {
  return (
    <>
      <PageHero
        eyebrow="Compliance"
        title="Protect Yourself from Fraud"
        subtitle="Stay alert, stay safe."
      />

      <Section>
        <div className="narrow">
          <Callout variant="warning">
            Never send money to someone you haven&apos;t met in person or to claim a &ldquo;prize,&rdquo;
            loan, job, or emergency you can&apos;t verify. Once funds are picked up, they generally cannot
            be recovered. If something feels wrong, stop and contact us.
          </Callout>
        </div>
      </Section>

      <Section muted>
        <SectionHeading title="Common scams to watch for" />
        <Accordion
          items={[
            {
              q: 'Lottery, prize, or sweepstakes "fees"',
              a: 'Scammers claim you have won a prize but demand an upfront payment for taxes or fees before you can collect - legitimate lotteries never require you to pay to receive winnings.',
            },
            {
              q: 'Romance and online relationship requests',
              a: 'Someone you have met online builds trust over time, then asks you to wire money for travel, medical bills, or an emergency they will never repay.',
            },
            {
              q: 'Fake emergencies impersonating family or officials',
              a: 'A caller pretends to be a relative in trouble or a government agent demanding immediate payment, pressuring you to send money before you can verify the story.',
            },
            {
              q: 'Job offers requiring upfront payment',
              a: 'A "job" asks you to pay for training, equipment, or processing fees, or to forward funds you receive - a sign the position is not real.',
            },
            {
              q: 'Overpayment and check-refund schemes',
              a: 'A buyer "accidentally" overpays with a check and asks you to wire back the difference, leaving you liable when the original check bounces.',
            },
          ]}
        />
      </Section>

      <Section>
        <SectionHeading title="Tips" />
        <div className="narrow">
          <Checklist
            items={[
              'Verify the request',
              'Never share your transaction ID with strangers',
              'Ask your agent if unsure',
            ]}
          />
        </div>
      </Section>

      <CtaBand heading="See something suspicious?">
        <ButtonPrimary href={routes.report.path}>Report or File a Complaint</ButtonPrimary>
        <a
          href={routes.contact.path}
          className="button"
        >
          Contact Us
        </a>
      </CtaBand>
    </>
  );
}
