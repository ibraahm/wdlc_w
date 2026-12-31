import { page, section } from './build';

// The single home for consumer rights and complaint escalation: the licenses
// page links here rather than repeating it.
export default page([
  {
    type: 'hero', eyebrow: 'Compliance', title: 'Report Fraud or File a Complaint',
    subtitle: 'One secure intake for fraud concerns, suspicious activity, transaction complaints, refund issues, and agent conduct.',
  },
  section([
    {
      type: 'facts', width: 'narrow',
      rows: [
        { label: 'Email', value: '<a href="mailto:{{company.emailCompliance}}">{{company.emailCompliance}}</a>' },
        { label: 'Fax', value: '{{company.complianceFax}}' },
        { label: 'Phone', value: '<a href="tel:{{company.tollFree}}">{{company.tollFree}}</a>' },
      ],
    },
  ]),
  section([
    { type: 'module', module: 'report.form', width: 'narrow' },
    {
      type: 'callout', variant: 'gold', width: 'narrow', space: 24,
      html: 'Fraud and suspicious activity reports are reviewed confidentially by Compliance. Customer complaints are routed for follow-up and response.',
    },
  ], { background: 'muted', title: 'Report or complaint form' }),
  section([
    {
      type: 'facts', width: 'narrow',
      rows: [
        { label: 'Before you pay', value: 'You receive a written disclosure of the exchange rate, all fees and taxes, the exact amount your recipient will get, and the date the money will be available - and the same details again on your receipt.' },
        { label: 'Cancel', value: 'You can cancel within at least 30 minutes of payment for a full refund, including fees, unless the funds have already been picked up or deposited. The exact cancellation window is shown on your receipt.' },
        { label: 'Report an error', value: 'You have 180 days from the promised availability date to report a problem with your transfer. Contact us using this form or the details above.' },
        { label: 'Our duty', value: 'We investigate every reported error - generally within 90 days - and tell you the result in writing, including your right to the documents we relied on. Where required, we refund or re-send your transfer.' },
      ],
    },
    {
      type: 'callout', variant: 'info', width: 'narrow', space: 20,
      html: 'These are general rights; the disclosures and receipt for your specific transfer always govern. Learn more at the <a href="https://www.consumerfinance.gov/ask-cfpb/what-is-a-remittance-transfer-and-what-are-my-rights-en-1161/" target="_blank" rel="noopener noreferrer">CFPB&rsquo;s guide to remittance transfers</a>.',
    },
  ], {
    anchor: 'your-rights', title: 'Your rights when you send money',
    subtitle: 'Federal law (the Remittance Transfer Rule, 12 CFR Part 1005, enforced by the Consumer Financial Protection Bureau) gives you specific rights on money transfers sent abroad.',
  }),
  section([
    {
      type: 'steps', width: 'narrow',
      items: [
        {
          title: 'Contact us first',
          body: 'Our consumer assistance team resolves most issues directly. Use the form above, call <strong>{{company.tollFree}}</strong>, or email <a href="mailto:{{company.emailCompliance}}">{{company.emailCompliance}}</a>. Please have your transaction details ready.',
        },
        {
          title: 'Escalate to the CFPB',
          body: 'If your issue isn&rsquo;t resolved, submit a complaint to the Consumer Financial Protection Bureau at <a href="https://www.consumerfinance.gov/complaint/" target="_blank" rel="noopener noreferrer">consumerfinance.gov/complaint</a> or call (855) 411-2372 (TTY/TDD 711).',
        },
        {
          title: 'Contact your state regulator',
          body: 'Each state&rsquo;s financial regulator is listed with its license on our <a href="/company/licenses">Licenses &amp; Regulatory Disclosures</a> page. Several states also require a specific consumer notice - select your state there to read it.',
        },
      ],
    },
  ], { background: 'muted', title: "If your complaint isn't resolved", subtitle: "Here's how to get it resolved - in order." }),
  section([
    { type: 'callout', variant: 'gold', html: 'View all license and regulatory information at <a href="/company/licenses">worlddirectlink.com/licenses</a>.' },
  ], {
    title: 'Licenses & regulatory disclosures',
    subtitle: 'For state license details, regulator contacts, and required disclosures, use the central licenses page.',
  }),
]);
