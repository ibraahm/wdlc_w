// Default home page content, stored in Puck format so it loads in the admin
// editor and renders through BlockRenderer. Seeded into the `home` CMS page;
// also used as a fallback if the page has no blocks yet.
export const defaultHomeBlocks = {
  root: { props: {} },
  content: [
    {
      type: 'HomeHero',
      props: {
        eyebrow: 'Global Money Transfer · Est. 1999 · NMLS 1119263',
        headingHtml: 'Connecting<br>the World,<br><em>since 1999.</em>',
        primaryText: 'Send Money Now',
        primaryHref: '/find-an-agent',
        secondaryText: 'Become an Agent',
        secondaryHref: '/agents/become-an-agent',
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
        buttonHref: '/about',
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
        buttonHref: '/about',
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
          { title: 'Licensed Backing', desc: 'Serve your community under a licensed money transmitter that has served families since 1999.' },
        ],
        buttonText: 'Apply Now',
        buttonHref: '/agents/become-an-agent',
      },
    },
  ],
};

type Block = { type?: string; props?: Record<string, unknown> };
type Stat = { value: string; label: string };
const MAX_HERO_STATS = 4;

/**
 * The home page used to show its trust stats twice: in the hero strip and again
 * in a separate "HomeStats" band (1999 / 25+ years in both). Fold any stats the
 * hero doesn't already show into the hero (up to 4) and drop the band. Runs at
 * render so it also tidies home content already stored in the CMS.
 */
export function mergeHomeStats<T>(blocks: T): T {
  const list: Block[] | null = Array.isArray(blocks)
    ? (blocks as Block[])
    : blocks && typeof blocks === 'object' && Array.isArray((blocks as { content?: unknown }).content)
      ? ((blocks as unknown as { content: Block[] }).content)
      : null;
  if (!list) return blocks;
  const hero = list.find((b) => b?.type === 'HomeHero');
  const band = list.find((b) => b?.type === 'HomeStats');
  if (!hero || !band) return blocks;

  const heroStats = Array.isArray(hero.props?.stats) ? (hero.props!.stats as Stat[]) : [];
  const bandStats = Array.isArray(band.props?.items) ? (band.props!.items as Stat[]) : [];
  const seen = new Set(heroStats.map((s) => s.value.trim().toLowerCase()));
  const merged = [...heroStats, ...bandStats.filter((s) => !seen.has(s.value.trim().toLowerCase()))].slice(0, MAX_HERO_STATS);

  const content = list
    .filter((b) => b !== band)
    .map((b) => (b === hero ? { ...b, props: { ...b.props, stats: merged } } : b));
  return (Array.isArray(blocks) ? content : { ...(blocks as object), content }) as T;
}
