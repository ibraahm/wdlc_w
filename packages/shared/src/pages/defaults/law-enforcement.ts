import { columns, page } from './build';

export default page([
  {
    type: 'hero', eyebrow: 'Compliance', title: 'Law Enforcement Requests',
    subtitle: 'World Direct Link cooperates fully with lawful requests from local, state, and federal law enforcement.',
  },
  columns([
    [
      { type: 'heading', text: 'How to submit a request' },
      {
        type: 'steps',
        items: [
          { title: 'Direct all records requests, subpoenas, summonses, and warrants to the BSA/AML Compliance Officer.' },
          { title: 'Include the requesting agency, point of contact, and any case or reference number.' },
          { title: 'We will acknowledge receipt and coordinate a timely response.' },
        ],
      },
    ],
    [
      { type: 'heading', text: 'Contact' },
      {
        type: 'callout', variant: 'gold',
        html: '<strong>Attn: BSA/AML Compliance Officer</strong><br>{{company.legalName}}<br>{{company.addressLine}}<br>{{company.city}}, {{company.state}} {{company.zip}}<br><br><a href="mailto:{{company.emailLawEnforcement}}">{{company.emailLawEnforcement}}</a><br><a href="tel:{{company.tollFree}}">{{company.tollFree}}</a>',
      },
    ],
  ], { layout: 'two' }),
]);
