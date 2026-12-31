import { columns, page, section } from './build';

// The corporate home page. Every fact is the company's own published copy;
// no growth figures are published, so none are shown. Its opening, the two
// statements, the numbered commitments and the newsroom and contact bands are
// code (apps/web/src/page-modules/company.tsx).
export default page([
  { type: 'module', module: 'company.hero' },
  columns([
    [
      {
        type: 'text', style: 'body',
        html: [
          '<p>World Direct Link, Corp. is a privately held, for-profit corporation organized under the laws of the State of Georgia on {{company.foundedDate}}, to operate an international money transfer business. The company was previously named North American Money Transfer, Inc. and adopted its current name effective February 14, 2018.</p>',
          '<p>We are a principal money transmitter and a registered Money Services Business with the U.S. Department of the Treasury&rsquo;s Financial Crimes Enforcement Network. Our services are offered exclusively in U.S. dollars through our authorized delegate network, with payouts delivered through our foreign correspondent network.</p>',
          '<p>We have never taken outside investment. Every decision is made with the customer in mind, not a quarterly report. The same families have trusted us for more than twenty-five years, and our incentive is their loyalty.</p>',
        ].join(''),
      },
    ],
    [
      {
        type: 'facts',
        rows: [
          { label: 'Legal name', value: '{{company.legalName}}' },
          { label: 'Former name', value: 'North American Money Transfer, Inc. (until Feb 14, 2018)' },
          { label: 'Organized', value: '{{company.foundedDate}} · State of {{company.foundedState}}' },
          { label: 'Ownership', value: 'Privately held, family-founded · no public equity' },
          { label: 'Headquarters', value: '{{company.address}}' },
          { label: 'Regulatory status', value: 'State-licensed money transmitter in {{licenses.count}} jurisdictions · FinCEN-registered MSB · NMLS ID {{company.nmls}}' },
          { label: 'Primary service', value: 'International money remittance (USD) through authorized agents' },
          { label: 'Payout', value: 'Cash pickup, bank deposit and mobile wallet via correspondent partners' },
        ],
      },
    ],
  ], {
    layout: 'two', anchor: 'about', eyebrow: 'About the company', title: 'Who we are',
    subtitle: 'A principal money transmitter and FinCEN-registered Money Services Business.',
  }),
  section([
    { type: 'module', module: 'company.statements' },
    {
      type: 'cards', columns: 4, space: 40,
      items: [
        { title: 'Customer first', html: 'No outside investors. Our margins go back into better service, lower fees and compliance, not dividends or venture returns.' },
        { title: 'Direct accountability', html: 'When a customer or agent has a problem, they reach a real person with the authority to fix it.' },
        { title: 'Long-term thinking', html: 'We have served the same communities for more than twenty-five years. Our incentive is loyalty, not short-term growth.' },
        { title: 'Compliance as a standard', html: 'Every agent, correspondent and transaction is held to the same program, because the trust of regulators and families depends on it.' },
      ],
    },
  ], { background: 'muted', anchor: 'mission', eyebrow: 'Mission, vision and values', title: 'What we are here to do, and how' }),
  section([
    {
      type: 'cards', columns: 3, tablet: 'one',
      items: [
        { title: '{{company.foundedYear}} · Organized in {{company.foundedState}}', html: 'Incorporated on {{company.foundedDate}}, as North American Money Transfer, Inc., and licensed in Georgia as a money transmitter on {{licenses.homeStateSince}}. Georgia remains our home state and regulator of record.' },
        { title: '2018 · Became World Direct Link, Corp.', html: 'The company adopted its current name effective February 14, 2018, reflecting a network that reaches well beyond North America to Africa, the Middle East, the Caribbean and beyond.' },
        { title: 'Today · {{licenses.count}} licensed jurisdictions', html: 'Active money transmitter licenses across the United States, a vetted correspondent network for payout, and an agent network supported by onboarding, training and a compliance program.' },
      ],
    },
  ], { eyebrow: 'Our story', title: 'Three chapters', subtitle: "The dates are the company's own records; the chapters between them are the work of agents and families." }),
  section([{ type: 'module', module: 'company.growth' }], {
    background: 'muted', anchor: 'growth', eyebrow: 'Growth', title: "How we grow, and how we don't",
    subtitle: 'Growth that outruns compliance is not growth we want. Each lever below is pulled only as the program behind it allows.',
  }),
  section([
    {
      type: 'cards', columns: 4,
      items: [
        { title: 'BSA/AML program', href: '/company/compliance', html: 'Customer identification, transaction monitoring, suspicious-activity reporting, OFAC sanctions screening and independent review, applied across every agent and corridor.' },
        { title: 'Correspondent due diligence', html: 'Payout partners undergo annual due diligence and ongoing risk-based monitoring before and while they deliver funds for our customers.' },
        { title: 'Agent oversight', href: '/us/agents/resources', html: 'A board-approved due-diligence checklist, risk-based re-review cadence, and required training with certification in BSA/AML, sanctions screening and fraud prevention.' },
        { title: 'Consumer protection', href: '/company/licenses', html: 'Written pre-payment disclosures, receipts, error-resolution rights and a published complaint process under federal remittance rules, with state regulator contacts listed for every license.' },
      ],
    },
  ], {
    anchor: 'governance', eyebrow: 'Governance and compliance', title: 'Built to the standard regulators expect',
    subtitle: 'The commitments behind every transaction, and the places to go when something needs attention.',
  }),
  section([
    {
      type: 'cards', columns: 3, tablet: 'one',
      items: [
        { title: 'Become an authorized agent', html: '<p>For retailers and community businesses in a licensed jurisdiction. Compliance training, onboarding and settlement support are provided.</p>', href: '/us/agents/become-an-agent', link: 'button', linkLabel: 'Apply as an agent' },
        { title: 'Payout and correspondent partners', html: '<p>Banks, mobile money operators and cash-payout networks in destination markets. Inquiries go to our operations team.</p>', href: '/us/support/contact', link: 'button-secondary', linkLabel: 'Partnership inquiries' },
        { title: 'Agent resources', html: '<p>Regulatory notices, training material and support for authorized agents.</p>', href: '/us/agents/resources', link: 'button-secondary', linkLabel: 'Agent resources' },
      ],
    },
  ], {
    background: 'muted', anchor: 'partners', eyebrow: 'Partners', title: 'Work with World Direct Link',
    subtitle: 'We grow through relationships: businesses that serve their communities as agents, and institutions that deliver funds in destination markets.',
  }),
  { type: 'module', module: 'company.newsroom' },
  { type: 'module', module: 'company.contact' },
  {
    type: 'cta', heading: 'Looking to send money?', subtext: 'The customer site helps you find the nearest authorized agent and know what to bring.',
    buttons: [{ label: 'Go to the customer site', href: '/us' }, { label: 'Find an agent', href: '/us/find-an-agent' }],
  },
]);
