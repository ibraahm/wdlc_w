// The component behind every module key in packages/shared/src/pages/
// modules.ts: the parts of a page that are built in code. A builder document
// names them; this is where the site finds them. registry.test.ts fails when
// a key has no component here, or a component has no key there.

import { createElement, type ComponentType, type ReactNode } from 'react';
import { pageModule } from '@wdlc/shared/pages/modules';
import HQMap from '@/components/HQMap';
import ProofBar from '@/components/ProofBar';
import NewsBody from '@/app/company/news/_body';
import SendMoneyDestinations from '@/app/us/send-money/_body';
import AgentFinder from '@/app/us/find-an-agent/_body';
import AgentApplication from '@/app/us/agents/become-an-agent/_body';
import LicenseRegister from '@/app/company/licenses/_body';
import { CompanyContact, CompanyGrowth, CompanyHero, CompanyNewsroom, CompanyStatements } from './company';
import { ContactHeadquarters, ContactMessageForm, ReportForm } from './forms';
import { HelpSearch } from './help';
import { HomeHelp, HomeHero, HomeNetwork, HomePrepare } from './home';

// Every component here renders with no props; a page that has request data for
// one (the agent finder's search) passes its own element to ManagedPage.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- components differ in their optional props
export const MODULE_COMPONENTS: Record<string, ComponentType<any>> = {
  'proof-bar': ProofBar,
  'hq-map': HQMap,
  'help.search': HelpSearch,
  'contact.headquarters': ContactHeadquarters,
  'contact.form': ContactMessageForm,
  'report.form': ReportForm,
  'becomeAgent.application': AgentApplication,
  'findAgent.finder': AgentFinder,
  'sendMoney.destinations': SendMoneyDestinations,
  'licenses.register': LicenseRegister,
  'home.hero': HomeHero,
  'home.network': HomeNetwork,
  'home.prepare': HomePrepare,
  'home.help': HomeHelp,
  'company.hero': CompanyHero,
  'company.statements': CompanyStatements,
  'company.growth': CompanyGrowth,
  'company.newsroom': CompanyNewsroom,
  'company.contact': CompanyContact,
  'news.body': NewsBody,
};

/**
 * Elements for the module keys a document places. A key the page may not use
 * (another built-in page's own part) or that has no component is left out, so
 * nothing renders for it.
 */
export function moduleNodes(keys: string[], pageKey: string | null): Record<string, ReactNode> {
  const nodes: Record<string, ReactNode> = {};
  for (const key of new Set(keys)) {
    const entry = pageModule(key);
    const component = MODULE_COMPONENTS[key];
    if (!entry || !component || (entry.page && entry.page !== pageKey)) continue;
    nodes[key] = createElement(component);
  }
  return nodes;
}
