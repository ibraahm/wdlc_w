// Default home page content in Puck format. Kept in sync with
// apps/web/src/lib/homeBlocks.ts (the runtime fallback). Seeded into the `home`
// CMS page so it renders and is editable in the admin Puck editor.
export const homeBlocks = {
  root: { props: {} },
  content: [
    {
      type: 'HomeHero',
      props: {
        eyebrow: 'Global Money Transfer · Est. 1999 · NMLS 1119263',
        headingHtml: 'Connecting<br>the World,<br><em>since 1999.</em>',
        primaryText: 'Send Money Now',
        primaryHref: '/us/find-an-agent',
        secondaryText: 'Become an Agent',
        secondaryHref: '/us/agents/become-an-agent',
        backgroundImage: '',
        stats: [
          { value: '1999', label: 'Founded' },
          { value: '25+', label: 'Years of Service' },
          { value: 'Licensed', label: 'Money Transmitter' },
          { value: 'FinCEN', label: 'Registered MSB' },
        ],
      },
    },
    {
      type: 'HomeAbout',
      props: {
        label: 'Our Story',
        headingHtml: 'Serving Families <em>Across Borders</em>',
        body: 'Since 1999, World Direct Link has helped customers in the United States support their families abroad. Nearly all of the transfers we handle are family support - money for everyday needs back home - and most are $500 or less.\nCustomers send in person at authorized agent locations in the states where we are licensed, and their families are paid through established partners in each destination country.',
        image: '',
        stats: [
          { title: 'Fast Transfers', desc: 'Typically ready for pickup or deposit within minutes, subject to compliance review.' },
          { title: 'Since 1999', desc: "Serving families for over 25 years." },
          { title: 'Payout Network', desc: 'Cash pickup, bank deposit, and mobile wallet payout in the countries we serve.' },
        ],
        buttonText: 'Learn More',
        buttonHref: '/company/about',
      },
    },
    {
      type: 'NetworkMap',
      props: {
        label: 'Payout Network',
        headingHtml: 'Where Your <em>Money Can Go</em>',
      },
    },
    {
      type: 'HomeWhy',
      props: {
        label: 'Why World Direct Link',
        headingHtml: 'What to Expect <em>From Us</em>',
        items: [
          { title: 'Speed', desc: 'Transfers are typically ready for pickup or deposit within minutes, subject to compliance review. Your receipt shows the date the money will be available.' },
          { title: 'Security', desc: 'Every transfer is screened against OFAC sanctions lists regardless of amount, and monitored under our BSA/AML compliance program.' },
          { title: 'Compliance', desc: 'World Direct Link is a FinCEN-registered MSB and state-licensed money transmitter in the states where we operate. Authorized delegates in our network are vetted, trained, and monitored under our compliance program.' },
          { title: 'Transparency', desc: 'Your exchange rate and all fees are disclosed to you up front at your authorized agent, before you pay - and again on your receipt.' },
        ],
        buttonText: 'View Coverage',
        buttonHref: '/company/about',
      },
    },
    {
      type: 'HomeAgentCta',
      props: {
        label: 'Agent Opportunity',
        headingHtml: 'Grow Your Business <em>With Our Network</em>',
        body: 'Build your business as an authorized World Direct Link agent. We provide training, compliance support, technology, and the backing of a licensed money transmitter.',
        features: [
          { title: 'Training', desc: 'Full onboarding, compliance training, and ongoing support from our regional team.' },
          { title: 'Technology', desc: 'Access to our platform, agent tools, and reporting dashboard.' },
          { title: 'Revenue', desc: 'Earn commission on the money-transfer services you offer your community.' },
          { title: 'Licensed Backing', desc: 'Serve your community under a licensed money transmitter serving customers since 1999.' },
        ],
        buttonText: 'Apply Now',
        buttonHref: '/us/agents/become-an-agent',
      },
    },
  ],
};
