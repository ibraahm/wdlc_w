// Each built-in page as the site ships it, written as a builder document. This
// is what the public site renders until someone publishes a change in the
// console, what the builder opens the first time, and what "Reset to original"
// goes back to.
//
// A page that has not been split into blocks is one module: its whole coded
// design. Splitting a page means writing its sections here as blocks, keeping
// as modules only the parts that need code.

import type { PageDocument } from '../blocks';
import { WHOLE_PAGES, bodyModuleKey } from '../modules';
import about from './about';
import accessibility from './accessibility';
import agentResources from './agent-resources';
import becomeAgent from './become-agent';
import company from './company';
import compliance from './compliance';
import complianceResources from './compliance-resources';
import contact from './contact';
import cookies from './cookies';
import electronicCommunications from './electronic-communications';
import findAgent from './find-agent';
import fraud from './fraud';
import help from './help';
import home from './home';
import lawEnforcement from './law-enforcement';
import licenses from './licenses';
import privacy from './privacy';
import report from './report';
import sendMoney from './send-money';
import services from './services';
import terms from './terms';
import trust from './trust';

const SPLIT: Record<string, PageDocument> = {
  about, accessibility, agentResources, becomeAgent, company, compliance, complianceResources, contact, cookies, electronicCommunications,
  findAgent, fraud, help, home, lawEnforcement, licenses, privacy, report, sendMoney, services, terms, trust,
};

const WHOLE: Record<string, PageDocument> = Object.fromEntries(
  WHOLE_PAGES.map((key) => [key, [{ id: 'body', type: 'module' as const, module: bodyModuleKey(key) }]]),
);

/** Keyed by the page's name in the website's route table. */
export const DEFAULT_DOCUMENTS: Record<string, PageDocument> = { ...WHOLE, ...SPLIT };

export const defaultDocument = (pageKey: string): PageDocument => DEFAULT_DOCUMENTS[pageKey] ?? [];
