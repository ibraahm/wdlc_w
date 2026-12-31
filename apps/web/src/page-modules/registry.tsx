// Every module on the site, gathered for the two routes that can show any
// page: the builder's canvas and the draft preview. Pages themselves import
// only their own (see shared.tsx). registry.test.ts fails when a module key in
// packages/shared/src/pages/modules.ts has no component, or a component has no
// key there.

import NewsBody from '@/app/company/news/_body';
import LicenseRegister from '@/app/company/licenses/_body';
import AgentApplication from '@/app/us/agents/become-an-agent/_body';
import AgentFinder from '@/app/us/find-an-agent/_body';
import SendMoneyDestinations from '@/app/us/send-money/_body';
import { COMPANY_MODULES } from './company';
import { CONTACT_MODULES, REPORT_MODULES } from './forms';
import { HELP_MODULES } from './help';
import { HOME_MODULES } from './home';
import { SHARED_MODULES, type ModuleComponents } from './shared';

export const ALL_MODULES: ModuleComponents = {
  ...SHARED_MODULES,
  ...HOME_MODULES,
  ...COMPANY_MODULES,
  ...HELP_MODULES,
  ...CONTACT_MODULES,
  ...REPORT_MODULES,
  'becomeAgent.application': AgentApplication,
  'findAgent.finder': AgentFinder,
  'sendMoney.destinations': SendMoneyDestinations,
  'licenses.register': LicenseRegister,
  'news.body': NewsBody,
};
