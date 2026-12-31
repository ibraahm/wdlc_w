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
export const WHOLE_PAGES = ['home', 'company', 'sendMoney', 'findAgent', 'becomeAgent', 'report', 'news', 'licenses', 'contact'] as const;

/** The module that is a whole page's coded design. */
export const bodyModuleKey = (pageKey: string) => `${pageKey}.body`;

const SHARED_MODULES: PageModule[] = [
  {
    key: 'proof-bar',
    label: 'Licence facts bar',
    description: 'The strip of verifiable facts under a page title: licensed money transmitter, NMLS number, jurisdictions. Switched on and off in Settings.',
    placement: 'block',
  },
];

/** The coded parts of pages that are otherwise blocks. */
const PAGE_MODULES: PageModule[] = [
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
