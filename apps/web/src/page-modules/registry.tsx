// The component behind every module key in packages/shared/src/pages/
// modules.ts: the parts of a page that are built in code. A builder document
// names them; this is where the site finds them. registry.test.ts fails when
// a key has no component here, or a component has no key there.

import { createElement, type ComponentType, type ReactNode } from 'react';
import { pageModule } from '@wdlc/shared/pages/modules';
import ProofBar from '@/components/ProofBar';
import { HelpSearch } from './help';
import HomeBody from '@/app/us/_body';
import CompanyBody from '@/app/company/_body';
import SendMoneyBody from '@/app/us/send-money/_body';
import FindAgentBody from '@/app/us/find-an-agent/_body';
import BecomeAgentBody from '@/app/us/agents/become-an-agent/_body';
import ReportBody from '@/app/us/compliance/report/_body';
import NewsBody from '@/app/company/news/_body';
import LicensesBody from '@/app/company/licenses/_body';
import ContactBody from '@/app/us/support/contact/_body';

// Every component here renders with no props; a page that has request data for
// one (the agent finder's search) passes its own element to ManagedPage.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- components differ in their optional props
export const MODULE_COMPONENTS: Record<string, ComponentType<any>> = {
  'proof-bar': ProofBar,
  'help.search': HelpSearch,
  'home.body': HomeBody,
  'company.body': CompanyBody,
  'sendMoney.body': SendMoneyBody,
  'findAgent.body': FindAgentBody,
  'becomeAgent.body': BecomeAgentBody,
  'report.body': ReportBody,
  'news.body': NewsBody,
  'licenses.body': LicensesBody,
  'contact.body': ContactBody,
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
