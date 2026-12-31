import { columns, page } from './build';

export default page([
  { type: 'hero', eyebrow: 'Support', title: 'Contact Us', subtitle: 'Reach our headquarters, customer support, claims team, or general inbox from one place.' },
  columns([
    [
      { type: 'heading', text: 'Corporate Headquarters' },
      { type: 'module', module: 'contact.headquarters' },
      { type: 'heading', text: 'Customer support & claims', space: 48 },
      {
        type: 'facts',
        rows: [
          { label: 'Support phone', value: '<a href="tel:{{company.tollFree}}">{{company.tollFree}}</a>' },
          { label: 'Claims email', value: '<a href="mailto:{{company.emailClaims}}">{{company.emailClaims}}</a>' },
          { label: 'Mail', value: 'Claims Department<br>{{company.addressLine}}<br>{{company.city}}, {{company.state}} {{company.zip}}' },
        ],
      },
      {
        type: 'callout', variant: 'gold', space: 20,
        html: 'For transaction help, include your transaction ID, transaction date, and sender or recipient details when available.',
      },
      { type: 'module', module: 'hq-map', space: 48 },
      {
        type: 'text', style: 'compact', space: 48,
        html: '<p>For fraud, suspicious activity, agent conduct, or complaint escalation, use <a href="/us/compliance/report">Report or File a Complaint</a>.</p>',
      },
    ],
    [
      { type: 'heading', text: 'Send a message' },
      { type: 'module', module: 'contact.form' },
    ],
  ], { layout: 'two' }),
]);
