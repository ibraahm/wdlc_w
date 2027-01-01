// Parts of the public site that are built in code and placed on a page as one
// piece: forms, maps, lists drawn from data. The builder can add, move and
// remove them; what is inside them is changed by a developer. The website maps
// each key to its component (apps/web/src/page-modules).

import { BUILT_IN_PAGES } from './built-in';

export type PageModule = {
  key: string;
  label: string;
  description: string;
  /** A full-width band of the page, or a piece that sits inside a section's column. */
  placement: 'block' | 'widget';
  /** Key of the one built-in page the module belongs to; absent when any page can use it. */
  page?: string;
};

/**
 * Built-in pages still drawn as one piece of code: their default document is a
 * single module, the whole design. A page leaves this list when its sections
 * are written as blocks in defaults/.
 */
export const WHOLE_PAGES = ['news'] as const;

/** The module that is a whole page's coded design. */
export const bodyModuleKey = (pageKey: string) => `${pageKey}.body`;

const SHARED_MODULES: PageModule[] = [
  {
    key: 'proof-bar',
    label: 'Licence facts bar',
    description: 'The strip of verifiable facts under a page title: licensed money transmitter, NMLS number, jurisdictions. Switched on and off in Settings.',
    placement: 'block',
  },
  {
    key: 'hq-map',
    label: 'Headquarters map',
    description: 'The map of the head office, with a link to directions.',
    placement: 'widget',
  },
];

/** The coded parts of pages that are otherwise blocks. */
const PAGE_MODULES: PageModule[] = [
  {
    key: 'home.hero',
    label: 'Home: opening with the agent locator',
    description: 'The headline, the three assurances, the phone number and the “Locate an agent” form.',
    placement: 'block',
    page: 'home',
  },
  {
    key: 'home.network',
    label: 'Home: where our agents are and where they send',
    description: 'The licensed jurisdictions and the destinations, drawn from the licensing record and the payout network.',
    placement: 'block',
    page: 'home',
  },
  {
    key: 'home.prepare',
    label: 'Home: arrive ready',
    description: 'What to bring, for the sender and for the receiver: two checklists with a note each.',
    placement: 'block',
    page: 'home',
  },
  {
    key: 'home.help',
    label: 'Home: call us, and become an agent',
    description: 'The two large invitations near the end of the page.',
    placement: 'block',
    page: 'home',
  },
  {
    key: 'company.hero',
    label: 'Corporate: opening with key figures',
    description: 'The headline and introduction, with the four company figures beside them.',
    placement: 'block',
    page: 'company',
  },
  {
    key: 'company.statements',
    label: 'Corporate: mission and vision',
    description: 'The two published statements, side by side.',
    placement: 'widget',
    page: 'company',
  },
  {
    key: 'company.growth',
    label: 'Corporate: how we grow',
    description: 'The five numbered commitments.',
    placement: 'widget',
    page: 'company',
  },
  {
    key: 'company.newsroom',
    label: 'Corporate: newsroom and media inquiries',
    description: 'The newsroom introduction with its two buttons, and the media contact.',
    placement: 'block',
    page: 'company',
  },
  {
    key: 'company.contact',
    label: 'Corporate: reach the company',
    description: 'Headquarters, complaints and general contacts, with the licensing notice under them.',
    placement: 'block',
    page: 'company',
  },
  {
    key: 'contact.headquarters',
    label: 'Headquarters details',
    description: 'The company name, address, phone numbers and email, from the company facts.',
    placement: 'widget',
    page: 'contact',
  },
  {
    key: 'contact.form',
    label: 'Contact form',
    description: 'The “Send a message” form. Messages arrive in the Submissions inbox.',
    placement: 'widget',
    page: 'contact',
  },
  {
    key: 'report.form',
    label: 'Report or complaint form',
    description: 'The intake form for fraud reports and complaints. Reports arrive in the Submissions inbox.',
    placement: 'widget',
    page: 'report',
  },
  {
    key: 'becomeAgent.application',
    label: 'Agent application',
    description: 'The application form in its steps, with the “Why partner with World Direct Link?” panels beside it.',
    placement: 'block',
    page: 'becomeAgent',
  },
  {
    key: 'findAgent.finder',
    label: 'Agent finder',
    description: 'The page title (which names the place or destination searched for), the map and list of agents, states and every location.',
    placement: 'block',
    page: 'findAgent',
  },
  {
    key: 'sendMoney.destinations',
    label: 'Send Money: introduction and destinations',
    description: 'The opening with the send-money box, how sending works, and the list of countries, drawn from the payout network.',
    placement: 'block',
    page: 'sendMoney',
  },
  {
    key: 'licenses.register',
    label: 'Licences, regulators and state notices',
    description: 'The key figures, the table of state licences with regulator contacts, the notices some states require, and the rights and fraud panels. Drawn from the licensing record.',
    placement: 'block',
    page: 'licenses',
  },
  {
    key: 'help.search',
    label: 'Help search box',
    description: 'The search field at the top of the Help Center. It is not switched on yet.',
    placement: 'widget',
    page: 'help',
  },
];

export const PAGE_MODULE_LIST: PageModule[] = [
  ...SHARED_MODULES,
  ...PAGE_MODULES,
  ...WHOLE_PAGES.map((key): PageModule => ({
    key: bodyModuleKey(key),
    label: `${BUILT_IN_PAGES.find((p) => p.key === key)?.name ?? key}: original design`,
    description: 'Everything this page shows as it was built in code.',
    placement: 'block',
    page: key,
  })),
];

export const pageModule = (key: string): PageModule | undefined => PAGE_MODULE_LIST.find((m) => m.key === key);

/** Modules the builder offers on a page: the shared ones, plus that built-in page's own. */
export const modulesFor = (pageKey: string | null): PageModule[] =>
  PAGE_MODULE_LIST.filter((m) => !m.page || m.page === pageKey);
