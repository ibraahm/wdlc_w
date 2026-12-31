import { page, section } from './build';

// Factual, verifiable statements only. The fact table is the one place on the
// site that lists the company facts together.
export default page([
  { type: 'hero', eyebrow: 'About Us', title: 'About World Direct Link', subtitle: 'Serving customers since {{company.foundedYear}}.' },
  { type: 'module', module: 'proof-bar' },
  section([
    {
      type: 'text', style: 'large',
      html: '<p>World Direct Link, Corp. is a state-licensed money transmitter and FinCEN-registered Money Services Business headquartered in Stone Mountain, Georgia. Since {{company.foundedYear}}, we have provided in-person money transfer services through authorized agent locations in the United States and established payout partners abroad.</p><p>Nearly all of the transfers we handle are family support - money our customers send home for everyday needs - and most are $500 or less.</p><p>Our business is built on long-term relationships with our agents, our banking and payout partners, and the regulators who supervise our licenses.</p>',
    },
  ]),
  section([
    {
      type: 'quote',
      items: [
        { label: 'Our mission', text: 'To make supporting family abroad simple and dependable, one everyday transfer at a time.' },
        { label: 'Our vision', text: 'To be the money transmitter families choose for the money that matters most at home, through a regulated network that our partners and regulators can rely on.' },
      ],
    },
  ], { background: 'muted' }),
  section([
    {
      type: 'facts',
      rows: [
        { label: 'Legal name', value: '{{company.legalName}}' },
        { label: 'Formerly', value: 'North American Money Transfer, Inc. (renamed February 14, 2018)' },
        { label: 'Incorporated', value: '{{company.foundedDate}} · {{company.foundedState}}' },
        { label: 'Structure', value: 'Privately held corporation' },
        { label: 'Primary service', value: 'Money transmission' },
        { label: 'Registration', value: 'FinCEN-registered Money Services Business · NMLS ID {{company.nmls}}' },
        { label: 'Licenses', value: 'Licensed in {{licenses.count}} U.S. jurisdictions · <a href="/company/licenses">View licenses →</a>' },
        { label: 'Headquarters', value: '{{company.address}}' },
        { label: 'Toll-free', value: '{{company.tollFree}}' },
        { label: 'General email', value: '{{company.emailGeneral}}' },
      ],
    },
  ], { title: 'At a glance' }),
  section([
    {
      type: 'cards', columns: 3, tablet: 'full',
      items: [
        { title: 'Licensed and registered', html: 'State-licensed in {{licenses.count}} U.S. jurisdictions and registered with FinCEN as a Money Services Business.', href: '/company/licenses', link: 'text', linkLabel: 'Licenses & disclosures' },
        { title: 'Authorized agents', html: 'Transfers are sent in person, in U.S. dollars, at authorized World Direct Link agent locations in the United States.', href: '/us/find-an-agent', link: 'text', linkLabel: 'Find an agent' },
        { title: 'Established payout partners', html: 'Funds are paid out through partners in each destination country, by cash pickup, bank deposit or mobile wallet where available.', href: '/us/send-money', link: 'text', linkLabel: 'Countries we serve' },
      ],
    },
  ], { background: 'muted', title: 'How we operate' }),
  section([
    {
      type: 'facts', layout: 'pairs',
      rows: [
        { label: 'Banking, payout and agent partnerships', value: '<a href="mailto:{{company.emailGeneral}}">{{company.emailGeneral}}</a> · <a href="tel:{{company.tollFree}}">{{company.tollFree}}</a>' },
        { label: 'Regulatory and law enforcement requests', value: 'See <a href="/company/compliance/law-enforcement">Law Enforcement Requests</a> for how to submit a request.' },
      ],
    },
  ], { title: 'For partners and regulators' }),
  {
    type: 'cta', heading: 'Ready to send money?',
    buttons: [{ label: 'Find an Agent', href: '/us/find-an-agent' }, { label: 'Send Money', href: '/us/send-money' }],
  },
]);
