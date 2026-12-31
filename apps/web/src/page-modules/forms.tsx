import ContactForm, { type Field } from '@/components/ContactForm';
import { company } from '@/lib/company';
import { routes } from '@/lib/routes';
import type { ModuleComponents } from './shared';

// The two website forms that post to the submissions inbox, and the
// headquarters details beside the contact form. Their fields and the address
// are code; the words around them on the page are blocks.

const CONTACT_FIELDS: Field[] = [
  { name: 'name', label: 'Full Name', type: 'text', required: true },
  { name: 'email', label: 'Email Address', type: 'email', required: true },
  { name: 'phone', label: 'Phone', type: 'tel', optional: true },
  { name: 'topic', label: 'Topic', type: 'select', required: true, options: ['General', 'Tracking', 'Refund', 'Claims', 'Agent support', 'Other'] },
  { name: 'transactionId', label: 'Transaction ID', type: 'text', optional: true },
  { name: 'subject', label: 'Subject', type: 'text', optional: true },
  { name: 'message', label: 'Message', type: 'textarea', required: true },
];

export function ContactMessageForm() {
  return (
    <ContactForm
      fields={CONTACT_FIELDS}
      submitLabel="Send Message"
      formSlug={routes.contact.formSlug}
      successMessage="Thanks for reaching out. We will get back to you shortly."
    />
  );
}

const REPORT_FIELDS: Field[] = [
  { name: 'issueType', label: 'What are you reporting?', type: 'select', required: true, options: ['Fraud or scam', 'Suspicious activity', 'Transaction issue', 'Refund or fee issue', 'Agent conduct', 'Other complaint'] },
  { name: 'reporterName', label: 'Your name', type: 'text', optional: true },
  { name: 'email', label: 'Email', type: 'email', optional: true },
  { name: 'phone', label: 'Phone', type: 'tel', optional: true },
  { name: 'location', label: 'Agent / location involved', type: 'text', optional: true },
  { name: 'dates', label: 'Date(s)', type: 'text', optional: true },
  { name: 'transactionIds', label: 'Transaction ID(s) if known', type: 'text', optional: true },
  { name: 'description', label: 'What happened?', type: 'textarea', required: true },
];

export function ReportForm() {
  return (
    <ContactForm
      fields={REPORT_FIELDS}
      submitLabel="Submit Report or Complaint" verificationContext="report_or_complaint"
      formSlug={routes.report.formSlug}
      successMessage="Thank you. Your report or complaint has been received and will be reviewed by the appropriate World Direct Link team."
    />
  );
}

export function ContactHeadquarters() {
  return (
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
          <a href={`tel:${company.tollFree}`}>{company.tollFree}</a>
        </div>
        <div>
          <span className="font-semibold text-ink">Phone: </span>
          <a href={`tel:${company.phone}`}>{company.phone}</a>
        </div>
        <div>
          <span className="font-semibold text-ink">Fax: </span>
          {company.fax}
        </div>
        <div>
          <span className="font-semibold text-ink">Email: </span>
          <a href={`mailto:${company.email}`}>{company.email}</a>
        </div>
      </dl>
    </div>
  );
}

export const CONTACT_MODULES: ModuleComponents = {
  'contact.headquarters': ContactHeadquarters,
  'contact.form': ContactMessageForm,
};

export const REPORT_MODULES: ModuleComponents = {
  'report.form': ReportForm,
};
