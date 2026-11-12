import { routes } from '@/lib/routes';
import { PageHero, Section, SectionHeading, Callout, FactTable, Steps } from '@/components/ui';
import ContactForm from '@/components/ContactForm';
import { company } from '@/lib/site';
import { getCmsPage, cmsMetadata } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';

const CFPB_COMPLAINT_URL = 'https://www.consumerfinance.gov/complaint/';
const CFPB_REMITTANCE_URL =
  'https://www.consumerfinance.gov/ask-cfpb/what-is-a-remittance-transfer-and-what-are-my-rights-en-1161/';

export async function generateMetadata() {
  const page = await getCmsPage('compliance/report');
  return cmsMetadata(page, {
    title: 'Report Fraud or File a Complaint | World Direct Link',
    description: 'Report fraud or file a complaint with World Direct Link, learn your rights on money transfers sent abroad, and how to escalate to the CFPB or your state regulator.',
  });
}

export default async function ReportPage() {
  const cmsPage = await getCmsPage('compliance/report');
  const cmsBlocks = Array.isArray(cmsPage?.blocks) && cmsPage.blocks.length > 0 ? cmsPage.blocks as {type:string;data:Record<string,unknown>}[] : null;
  return (
    <>
      {cmsBlocks ? <BlockRenderer blocks={cmsBlocks} /> : (
        <>
      <PageHero
        eyebrow="Compliance"
        title="Report Fraud or File a Complaint"
        subtitle="One secure intake for fraud concerns, suspicious activity, transaction complaints, refund issues, and agent conduct."
      />

      <Section>
        <div className="max-w-3xl space-y-6">
          <FactTable
            rows={[
              { label: 'Email', value: <a className="text-primary hover:underline" href={`mailto:${company.emails.compliance}`}>{company.emails.compliance}</a> },
              { label: 'Fax', value: company.complianceFax },
              { label: 'Phone', value: <a className="text-primary hover:underline" href={`tel:${company.tollFree}`}>{company.tollFree}</a> },
            ]}
          />
        </div>
      </Section>

      <Section muted>
        <SectionHeading title="Report or complaint form" />
        <div className="max-w-2xl space-y-6">
          <ContactForm
            fields={[
              { name: 'issueType', label: 'What are you reporting?', type: 'select', required: true, options: ['Fraud or scam', 'Suspicious activity', 'Transaction issue', 'Refund or fee issue', 'Agent conduct', 'Other complaint'] },
              { name: 'reporterName', label: 'Your name', type: 'text', optional: true },
              { name: 'email', label: 'Email', type: 'email', optional: true },
              { name: 'phone', label: 'Phone', type: 'tel', optional: true },
              { name: 'location', label: 'Agent / location involved', type: 'text', optional: true },
              { name: 'dates', label: 'Date(s)', type: 'text', optional: true },
              { name: 'transactionIds', label: 'Transaction ID(s) if known', type: 'text', optional: true },
              { name: 'description', label: 'What happened?', type: 'textarea', required: true },
            ]}
            submitLabel="Submit Report or Complaint" action="report_or_complaint"
            formSlug="suspicious-activity-report"
            successMessage="Thank you. Your report or complaint has been received and will be reviewed by the appropriate World Direct Link team."
          />
          <Callout variant="gold">
            Fraud and suspicious activity reports are reviewed confidentially by Compliance. Customer complaints are routed for follow-up and response.
          </Callout>
        </div>
      </Section>

      {/* The single home for consumer rights and complaint escalation (the
          licenses page links here rather than repeating it). */}
      <Section>
        <div id="your-rights" className="scroll-mt-28" />
        <SectionHeading
          title="Your rights when you send money"
          subtitle="Federal law (the Remittance Transfer Rule, 12 CFR Part 1005, enforced by the Consumer Financial Protection Bureau) gives you specific rights on money transfers sent abroad."
        />
        <div className="max-w-3xl space-y-4">
          <FactTable
            rows={[
              { label: 'Before you pay', value: 'You receive a written disclosure of the exchange rate, all fees and taxes, the exact amount your recipient will get, and the date the money will be available - and the same details again on your receipt.' },
              { label: 'Cancel', value: 'You can cancel within at least 30 minutes of payment for a full refund, including fees, unless the funds have already been picked up or deposited. The exact cancellation window is shown on your receipt.' },
              { label: 'Report an error', value: 'You have 180 days from the promised availability date to report a problem with your transfer. Contact us using this form or the details above.' },
              { label: 'Our duty', value: 'We investigate every reported error - generally within 90 days - and tell you the result in writing, including your right to the documents we relied on. Where required, we refund or re-send your transfer.' },
            ]}
          />
          <Callout variant="info">
            These are general rights; the disclosures and receipt for your specific transfer always govern. Learn more at the{' '}
            <a href={CFPB_REMITTANCE_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
              CFPB&rsquo;s guide to remittance transfers
            </a>
            .
          </Callout>
        </div>
      </Section>

      <Section muted>
        <SectionHeading
          title="If your complaint isn't resolved"
          subtitle="Here's how to get it resolved - in order."
        />
        <div className="max-w-3xl">
          <Steps
            items={[
              {
                title: 'Contact us first',
                body: (
                  <>
                    Our consumer assistance team resolves most issues directly. Use the form above, call{' '}
                    <strong>{company.tollFree}</strong>, or email{' '}
                    <a href={`mailto:${company.emails.compliance}`} className="underline">{company.emails.compliance}</a>.
                    Please have your transaction details ready.
                  </>
                ),
              },
              {
                title: 'Escalate to the CFPB',
                body: (
                  <>
                    If your issue isn&rsquo;t resolved, submit a complaint to the Consumer Financial Protection Bureau at{' '}
                    <a href={CFPB_COMPLAINT_URL} target="_blank" rel="noopener noreferrer" className="underline">consumerfinance.gov/complaint</a>{' '}
                    or call (855) 411-2372 (TTY/TDD 711).
                  </>
                ),
              },
              {
                title: 'Contact your state regulator',
                body: (
                  <>
                    Each state&rsquo;s financial regulator is listed with its license on our{' '}
                    <a href={routes.licenses.path} className="underline">Licenses &amp; Regulatory Disclosures</a> page. Several states also
                    require a specific consumer notice - select your state there to read it.
                  </>
                ),
              },
            ]}
          />
        </div>
      </Section>

      <Section>
        <SectionHeading
          title="Licenses & regulatory disclosures"
          subtitle="For state license details, regulator contacts, and required disclosures, use the central licenses page."
        />
        <Callout variant="gold">
          View all license and regulatory information at{' '}
          <a href={routes.licenses.path} className="font-semibold underline">worlddirectlink.com/licenses</a>.
        </Callout>
      </Section>
        </>
      )}
    </>
  );
}
