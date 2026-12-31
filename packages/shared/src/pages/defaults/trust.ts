import { columns, page, section } from './build';

// One place that links everything a customer, bank or partner checks before
// trusting a money transmitter. Facts only; each card leads to the full page.
export default page([
  { type: 'hero', eyebrow: 'Trust & Safety', title: 'Trust & Safety', subtitle: 'How we protect our customers and the money they send to their families.' },
  { type: 'module', module: 'proof-bar' },
  columns([
    [
      {
        type: 'text', style: 'large',
        html: '<p>{{company.legalName}} is a state-licensed money transmitter and FinCEN-registered Money Services Business. Every transfer is sent through an authorized agent under our license and paid out through established partners in the destination country.</p><p>Anyone can confirm our licenses on the <a href="{{company.nmlsUrl}}" target="_blank" rel="noopener noreferrer">NMLS Consumer Access</a> website.</p>',
      },
    ],
    [
      {
        type: 'panel', label: 'How we protect transfers',
        items: [
          'Licensed in {{licenses.count}} U.S. jurisdictions and registered with FinCEN',
          'Sanctions screening on every transaction, for sender and recipient',
          'Agents vetted, trained and monitored under our compliance program',
          'Records kept as federal and state law require',
        ],
      },
    ],
  ], { layout: 'aside' }),
  section([
    {
      type: 'cards', columns: 4,
      items: [
        { title: 'Licenses & disclosures', href: '/company/licenses', html: 'Our money transmitter licenses in {{licenses.count}} U.S. jurisdictions, with license numbers and state regulator contacts.' },
        { title: 'Compliance program', href: '/company/compliance', html: 'How we meet our federal and state anti-money-laundering and sanctions obligations.' },
        { title: 'Fraud & consumer scams', href: '/us/compliance/fraud', html: 'Common scams to watch for, and what to do if someone asks you to send money.' },
        { title: 'Report a problem or complaint', href: '/us/compliance/report', html: 'Tell us about a problem with a transfer or an agent, and how complaints are handled.' },
        { title: 'Check on a transfer', href: '/us/support/contact', html: 'Ask about the status of a transfer you have sent.' },
        { title: 'Privacy', href: '/us/privacy', html: 'What information we collect, why, and how it is protected.' },
        { title: 'Law enforcement requests', href: '/company/compliance/law-enforcement', html: 'How authorities can submit legal process to World Direct Link.' },
        { title: 'Accessibility', href: '/us/accessibility', html: 'Our commitment to a website everyone can use.' },
      ],
    },
  ], { background: 'muted', title: 'Everything in one place' }),
  section([
    {
      type: 'checklist', width: 'narrow',
      items: [
        'Only send money to people you know and have met in person.',
        'A real prize, loan or job never asks you to pay first.',
        'Be careful if someone pressures you to send money quickly or to keep it secret.',
        'Double-check your recipient’s full name, phone number and country before you send.',
        'If you think you sent money to a scammer, call us right away at <a href="tel:{{company.tollFree}}">{{company.tollFree}}</a>.',
      ],
    },
  ], { title: 'Staying safe when you send' }),
  {
    type: 'cta', heading: 'Questions about a transfer?', subtext: 'Our customer support team can help, and our complaint process is open to everyone.',
    buttons: [{ label: 'Contact us', href: '/us/support/contact' }, { label: 'Report a problem', href: '/us/compliance/report' }],
  },
]);
