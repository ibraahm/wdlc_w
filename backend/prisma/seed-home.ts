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
        ],
      },
    },
    {
      type: 'HomeAbout',
      props: {
        label: 'Our Story',
        headingHtml: 'Trusted by Families <em>Across the Globe</em>',
        body: 'World Direct Link, Corp. has been connecting people with their loved ones since 1999. From our headquarters in Stone Mountain, Georgia, we operate from the United States in the states where we are licensed.\nFor international payouts, we work through trusted payout partners in receiving countries and continue to seek additional partners to expand reliable service for customers and families.',
        image: '',
        stats: [
          { title: 'Fast Transfers', desc: 'Most transfers are ready for payout within minutes.' },
          { title: 'Trusted Service', desc: "The reliability you've known for decades." },
          { title: 'Global Network', desc: 'Our established worldwide payout network.' },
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
        headingHtml: 'Built on Trust, <em>Driven by Purpose</em>',
        items: [
          { title: 'Speed', desc: 'Most transfers complete within minutes. Real-time tracking keeps senders and recipients informed every step of the way.' },
          { title: 'Security', desc: 'Every transfer is screened against OFAC sanctions lists regardless of amount, and monitored under our BSA/AML compliance program.' },
          { title: 'Compliance', desc: 'World Direct Link is a FinCEN-registered MSB and state-licensed money transmitter in the states where we operate. Authorized delegates in our network are vetted, trained, and monitored under our compliance program.' },
          { title: 'Transparency', desc: 'Your exchange rate and all fees are disclosed to you up front at your authorized agent, before you pay - and again on your receipt.' },
        ],
        buttonText: 'View Coverage',
        buttonHref: '/company/about',
      },
    },
    {
      type: 'HomeStats',
      props: {
        items: [
          { value: '1999', label: 'Serving Families Since' },
          { value: '25+', label: 'Years of Trusted Service' },
          { value: 'FinCEN', label: 'Registered MSB' },
          { value: 'OFAC', label: 'Screened Transfers' },
        ],
      },
    },
    {
      type: 'HomeAgentCta',
      props: {
        label: 'Agent Opportunity',
        headingHtml: 'Grow Your Business <em>With Our Network</em>',
        body: 'Build your business as an authorized World Direct Link agent. We provide training, compliance support, technology, and a trusted brand.',
        features: [
          { title: 'Training', desc: 'Full onboarding, compliance training, and ongoing support from our regional team.' },
          { title: 'Technology', desc: 'Access to our platform, agent tools, and reporting dashboard.' },
          { title: 'Revenue', desc: 'Earn commission on the money-transfer services you offer your community.' },
          { title: 'Brand Trust', desc: 'Serve your community under a licensed money transmitter operating since 1999.' },
        ],
        buttonText: 'Apply Now',
        buttonHref: '/us/agents/become-an-agent',
      },
    },
  ],
};
