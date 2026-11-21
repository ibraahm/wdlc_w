import { pageMetadata } from '@/lib/page-metadata';
import { routes } from '@/lib/routes';
import Link from 'next/link';
import { PageHero, Section, SectionHeading, Callout } from '@/components/ui';
import ContactForm, { type Field } from '@/components/ContactForm';
import HQMap from '@/components/HQMap';
import { company } from '@/lib/company';

export const metadata = pageMetadata(routes.contact, {
    title: 'Contact Us',
    description: 'Contact World Direct Link headquarters, customer support, claims, or general support from one place.',
  });

const fields: Field[] = [
  { name: 'name', label: 'Full Name', type: 'text', required: true },
  { name: 'email', label: 'Email Address', type: 'email', required: true },
  { name: 'phone', label: 'Phone', type: 'tel', optional: true },
  { name: 'topic', label: 'Topic', type: 'select', required: true, options: ['General', 'Tracking', 'Refund', 'Claims', 'Agent support', 'Other'] },
  { name: 'transactionId', label: 'Transaction ID', type: 'text', optional: true },
  { name: 'subject', label: 'Subject', type: 'text', optional: true },
  { name: 'message', label: 'Message', type: 'textarea', required: true },
];

export default async function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Support"
        title="Contact Us"
        subtitle="Reach our headquarters, customer support, claims team, or general inbox from one place."
      />

      <Section>
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="grid content-start gap-12">
            <div>
              <SectionHeading title="Corporate Headquarters" />
              <div className="copy">
                <p className="sub-title">{company.legalName}</p>
                <address className="not-italic">
                  {company.address.line1}
                  <br />
                  {company.address.city}, {company.address.state} {company.address.zip}
                </address>
                <dl>
                  <div>
                    <span className="font-semibold text-ink">Toll-Free: </span>
                    <a href={`tel:${company.tollFree}`}>
                      {company.tollFree}
                    </a>
                  </div>
                  <div>
                    <span className="font-semibold text-ink">Phone: </span>
                    <a href={`tel:${company.phone}`}>
                      {company.phone}
                    </a>
                  </div>
                  <div>
                    <span className="font-semibold text-ink">Fax: </span>
                    {company.fax}
                  </div>
                  <div>
                    <span className="font-semibold text-ink">Email: </span>
                    <a href={`mailto:${company.email}`}>
                      {company.email}
                    </a>
                  </div>
                </dl>
              </div>
            </div>

            <div>
              <SectionHeading title="Customer support & claims" />
              <dl className="facts">
                <div>
                  <dt>Support phone</dt>
                  <dd>
                    <a href={`tel:${company.tollFree}`}>
                      {company.tollFree}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>Claims email</dt>
                  <dd>
                    <a href={`mailto:${company.emails.claims}`}>
                      {company.emails.claims}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>Mail</dt>
                  <dd>
                    Claims Department<br />
                    {company.address.line1}<br />
                    {company.address.city}, {company.address.state} {company.address.zip}
                  </dd>
                </div>
              </dl>
              <div className="mt-5">
                <Callout variant="gold">
                  For transaction help, include your transaction ID, transaction date, and sender or recipient details when available.
                </Callout>
              </div>
            </div>

            <div>
              <HQMap />
            </div>

            <p className="copy text-[0.9375rem]">
              For fraud, suspicious activity, agent conduct, or complaint escalation, use{' '}
              <Link href={routes.report.path}>
                Report or File a Complaint
              </Link>
              .
            </p>
          </div>

          <div>
            <SectionHeading title="Send a message" />
            <ContactForm
              fields={fields}
              submitLabel="Send Message"
              formSlug={routes.contact.formSlug}
              successMessage="Thanks for reaching out. We will get back to you shortly."
            />
          </div>
        </div>
      </Section>
    </>
  );
}
