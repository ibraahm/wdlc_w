// The component behind every module key in packages/shared/src/pages/
// modules.ts: the parts of a page that are built in code. A builder document
// names them; this is where the site finds them. registry.test.ts fails when
// a key has no component here, or a component has no key there.

import { createElement, type ComponentType, type ReactNode } from 'react';
import { pageModule } from '@wdlc/shared/pages/modules';
import ProofBar from '@/components/ProofBar';
import HomeBody from '@/app/us/_body';
import CompanyBody from '@/app/company/_body';
import AboutBody from '@/app/company/about/_body';
import ServicesBody from '@/app/us/services/_body';
import SendMoneyBody from '@/app/us/send-money/_body';
import FindAgentBody from '@/app/us/find-an-agent/_body';
import BecomeAgentBody from '@/app/us/agents/become-an-agent/_body';
import AgentResourcesBody from '@/app/us/agents/resources/_body';
import ComplianceBody from '@/app/company/compliance/_body';
import FraudBody from '@/app/us/compliance/fraud/_body';
import ReportBody from '@/app/us/compliance/report/_body';
import LawEnforcementBody from '@/app/company/compliance/law-enforcement/_body';
import ComplianceResourcesBody from '@/app/company/compliance/resources/_body';
import NewsBody from '@/app/company/news/_body';
import LicensesBody from '@/app/company/licenses/_body';
import TrustBody from '@/app/us/trust/_body';
import HelpBody from '@/app/us/support/help/_body';
import ContactBody from '@/app/us/support/contact/_body';
import PrivacyBody from '@/app/us/privacy/_body';
import TermsBody from '@/app/us/terms/_body';
import AccessibilityBody from '@/app/us/accessibility/_body';
import CookiesBody from '@/app/us/legal/cookies/_body';
import ElectronicCommunicationsBody from '@/app/us/legal/electronic-communications/_body';

// Every component here renders with no props; a page that has request data for
// one (the agent finder's search) passes its own element to ManagedPage.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- components differ in their optional props
export const MODULE_COMPONENTS: Record<string, ComponentType<any>> = {
  'proof-bar': ProofBar,
  'home.body': HomeBody,
  'company.body': CompanyBody,
  'about.body': AboutBody,
  'services.body': ServicesBody,
  'sendMoney.body': SendMoneyBody,
  'findAgent.body': FindAgentBody,
  'becomeAgent.body': BecomeAgentBody,
  'agentResources.body': AgentResourcesBody,
  'compliance.body': ComplianceBody,
  'fraud.body': FraudBody,
  'report.body': ReportBody,
  'lawEnforcement.body': LawEnforcementBody,
  'complianceResources.body': ComplianceResourcesBody,
  'news.body': NewsBody,
  'licenses.body': LicensesBody,
  'trust.body': TrustBody,
  'help.body': HelpBody,
  'contact.body': ContactBody,
  'privacy.body': PrivacyBody,
  'terms.body': TermsBody,
  'accessibility.body': AccessibilityBody,
  'cookies.body': CookiesBody,
  'electronicCommunications.body': ElectronicCommunicationsBody,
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
