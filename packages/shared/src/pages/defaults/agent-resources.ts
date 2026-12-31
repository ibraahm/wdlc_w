import { page, section } from './build';

export default page([
  { type: 'hero', eyebrow: 'Agents & Partners', title: 'Agent Resources' },
  section([
    { type: 'text', style: 'lead', html: '<p>Authorized agents can access the tools and documents needed to stay compliant and serve customers well.</p>' },
  ]),
  section([
    {
      type: 'panel', level: 'h2', width: 'narrow', title: 'Getting your documents',
      html: '<p>Compliance documents, training materials, and operational forms are provided to authorized agents by our compliance team. To request a document, contact compliance.</p>',
      button: { label: 'Email Compliance', href: 'mailto:{{company.emailCompliance}}' },
    },
  ], { background: 'muted' }),
  section([
    {
      type: 'cards', columns: 3,
      items: [
        { title: 'BSA/AML Agent Compliance Program & acknowledgement forms' },
        { title: 'Training materials and annual refresher quiz' },
        { title: 'SAR Referral Form (English / Soomaali)' },
        { title: 'Recordkeeping and ID requirements quick guide' },
        { title: 'Consumer notice and signage (Agent Certificate)' },
        { title: 'Pre-payment disclosure guidance' },
        { title: 'Returned check reporting', html: 'Report returned checks to <a href="mailto:{{company.emailReturns}}">{{company.emailReturns}}</a>.' },
      ],
    },
  ], { title: "What you'll find" }),
  section([
    {
      type: 'checklist', width: 'narrow',
      items: [
        'Required consumer notice and Agent Certificate posting guidance',
        'State-specific recordkeeping and reporting notices (e.g., Arizona thresholds)',
        'Pre-payment disclosure requirements (Dodd-Frank §1073 / EFTA)',
        'Updates to OFAC screening and reporting procedures',
        'Annual training and independent review reminders',
      ],
    },
  ], {
    background: 'muted', anchor: 'notices', title: 'Regulatory notices for agents',
    subtitle: 'Posting requirements and updates for authorized World Direct Link agents. Full documents are available from our compliance team.',
  }),
  section([
    { type: 'callout', variant: 'info', html: 'Compliance questions? <a href="mailto:{{company.emailCompliance}}">{{company.emailCompliance}}</a>' },
  ]),
]);
