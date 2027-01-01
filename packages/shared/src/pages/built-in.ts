// The pages built into the public site's code. The console lists them beside
// the pages made in it, and can switch each off, retitle it for search engines
// and redesign it; the site's code stays the starting point and the fallback.
//
// `key` is the page's name in the website's route table (apps/web/src/lib/
// routes.ts), which stays the one place its path is written: a test there
// fails when the two disagree. Titles and descriptions may use dynamic values
// ({{company.nmls}}, see tokens.ts).

import type { SiteId } from './paths';

export type BuiltInPage = {
  key: string;
  path: string;
  site: SiteId;
  /** What the console calls the page. */
  name: string;
  /** Browser-tab and search title; the site adds the brand after it. */
  title: string;
  /** Use the title whole, with no brand added. */
  titleAbsolute?: true;
  description: string;
  /** The page cannot be switched off: each site needs its front page. */
  alwaysOn?: true;
  /** Visitors rely on the page for a legal or regulatory reason; the console asks before switching it off. */
  required?: string;
};

const LEGAL = 'It is a policy the site links to from every page.';

export const BUILT_IN_PAGES: BuiltInPage[] = [
  {
    key: 'home', path: '/us', site: 'us', name: 'Customer home page', alwaysOn: true,
    title: 'Find a Money Transfer Agent Near You',
    description: 'Locate an authorized World Direct Link agent to send money to Somalia, Ethiopia, Africa and the Middle East. Licensed U.S. money transmitter (NMLS {{company.nmls}}), serving customers since {{company.foundedYear}}.',
  },
  {
    key: 'company', path: '/company', site: 'company', name: 'Corporate home page', alwaysOn: true,
    title: '{{company.legalName}} | Corporate', titleAbsolute: true,
    description: '{{company.legalName}} is a privately held, {{company.foundedState}}-founded money transmitter serving families in the United States since {{company.foundedYear}} through authorized agents. Mission, governance, compliance program, newsroom and partnerships.',
  },
  {
    key: 'about', path: '/company/about', site: 'company', name: 'About Us',
    title: 'About Us',
    description: 'World Direct Link, Corp. is a state-licensed money transmitter and FinCEN-registered Money Services Business (NMLS {{company.nmls}}) headquartered in Stone Mountain, Georgia, operating since {{company.foundedYear}}.',
  },
  {
    key: 'services', path: '/us/services', site: 'us', name: 'Our Services',
    title: 'Our Services',
    description: 'How your recipient can be paid when you send money with World Direct Link: cash pickup, bank deposit, or mobile wallet. Transfers are started in person at an authorized agent.',
  },
  {
    key: 'sendMoney', path: '/us/send-money', site: 'us', name: 'Send Money',
    title: 'Send Money to Somalia, Kenya, Africa & Worldwide from the USA',
    description: 'Send money from the United States to Somalia, Kenya, East Africa and worldwide with World Direct Link, a licensed U.S. money transmitter (NMLS {{company.nmls}}). Cash pickup, bank deposit, and mobile wallet payout. Choose your destination country.',
  },
  {
    key: 'findAgent', path: '/us/find-an-agent', site: 'us', name: 'Find an Agent',
    title: 'Find a Money Transfer Agent Near You | Send Money to Somalia, Kenya & Africa',
    description: 'Find a World Direct Link, Corp. authorized money-transmission agent near you. Send money to Somalia, Kenya, across Africa and the Middle East - cash pickup, bank deposit and mobile wallet payout.',
  },
  {
    key: 'becomeAgent', path: '/us/agents/become-an-agent', site: 'us', name: 'Become an Agent',
    title: 'Become an Agent',
    description: 'Partner with World Direct Link to offer money transfer services, earn commissions, and serve your community with ongoing support.',
  },
  {
    key: 'agentResources', path: '/us/agents/resources', site: 'us', name: 'Agent Resources',
    title: 'Agent Resources',
    description: 'Tools and documents World Direct Link authorized delegates need to stay compliant and serve customers well.',
  },
  {
    key: 'compliance', path: '/company/compliance', site: 'company', name: 'Compliance & Anti-Money Laundering',
    title: 'Compliance & Anti-Money Laundering',
    description: 'World Direct Link maintains a risk-based BSA/AML compliance program, approved by its Board of Directors and reviewed independently.',
  },
  {
    key: 'fraud', path: '/us/compliance/fraud', site: 'us', name: 'Protect Yourself from Fraud',
    title: 'Protect Yourself from Fraud',
    description: 'Stay alert to common money-transfer scams and learn how to protect yourself when sending money with World Direct Link.',
  },
  {
    key: 'report', path: '/us/compliance/report', site: 'us', name: 'Report Fraud or File a Complaint',
    title: 'Report Fraud or File a Complaint',
    description: 'Report fraud or file a complaint with World Direct Link, learn your rights on money transfers sent abroad, and how to escalate to the CFPB or your state regulator.',
    required: 'It is where customers file complaints and read their rights, and the licenses page sends them here.',
  },
  {
    key: 'lawEnforcement', path: '/company/compliance/law-enforcement', site: 'company', name: 'Law Enforcement Requests',
    title: 'Law Enforcement Requests',
    description: 'How law enforcement agencies can submit lawful records requests to World Direct Link, Corp.',
  },
  {
    key: 'complianceResources', path: '/company/compliance/resources', site: 'company', name: 'Compliance Resources',
    title: 'Compliance Resources',
    description: 'Helpful compliance references for customers, agents, and partners of World Direct Link, Corp.',
  },
  {
    key: 'news', path: '/company/news', site: 'company', name: 'Newsroom',
    title: 'Newsroom',
    description: 'Stay up to date on World Direct Link news, community initiatives, and service updates.',
  },
  {
    key: 'licenses', path: '/company/licenses', site: 'company', name: 'Licenses & Regulatory Disclosures',
    title: 'Licenses & Regulatory Disclosures',
    description: 'World Direct Link is a FinCEN-registered Money Services Business and a state-licensed money transmitter (NMLS ID {{company.nmls}}). View our licenses by state, regulator contacts, and required consumer disclosures.',
    required: 'It carries the state licences, regulator contacts and the consumer notices several states require.',
  },
  {
    key: 'trust', path: '/us/trust', site: 'us', name: 'Trust & Safety',
    title: 'Trust & Safety',
    description: 'How World Direct Link protects customers and their transfers: state licenses (NMLS {{company.nmls}}), compliance program, fraud awareness, complaints and privacy - all in one place.',
  },
  {
    key: 'help', path: '/us/support/help', site: 'us', name: 'Help Center',
    title: 'Help Center',
    description: 'Find answers about sending money, fees, refunds, and your consumer rights with World Direct Link.',
  },
  {
    key: 'contact', path: '/us/support/contact', site: 'us', name: 'Contact Us',
    title: 'Contact Us',
    description: 'Contact World Direct Link headquarters, customer support, claims, or general support from one place.',
    required: 'It is how customers reach the company, and several removed pages redirect to it.',
  },
  {
    key: 'privacy', path: '/us/privacy', site: 'us', name: 'Privacy Policy',
    title: 'Privacy Policy',
    description: 'Privacy policy for World Direct Link, Corp.',
    required: LEGAL,
  },
  {
    key: 'terms', path: '/us/terms', site: 'us', name: 'Terms of Use',
    title: 'Terms of Use',
    description: 'Terms of use for the World Direct Link, Corp. website.',
    required: LEGAL,
  },
  {
    key: 'accessibility', path: '/us/accessibility', site: 'us', name: 'Accessibility Statement',
    title: 'Accessibility Statement',
    description: 'World Direct Link, Corp. is committed to digital accessibility for all users.',
  },
  {
    key: 'cookies', path: '/us/legal/cookies', site: 'us', name: 'Cookie Policy',
    title: 'Cookie Policy',
    description: 'How World Direct Link, Corp. uses cookies and similar technologies on this website.',
    required: LEGAL,
  },
  {
    key: 'electronicCommunications', path: '/us/legal/electronic-communications', site: 'us', name: 'Electronic Communications Consent',
    title: 'Electronic Communications Consent',
    description: 'Consent to receive disclosures and communications electronically from World Direct Link, Corp.',
    required: 'The website forms ask visitors to agree to it.',
  },
];

export const builtInPage = (key: string): BuiltInPage | undefined => BUILT_IN_PAGES.find((p) => p.key === key);
export const builtInPageAt = (path: string): BuiltInPage | undefined => BUILT_IN_PAGES.find((p) => p.path === path);
