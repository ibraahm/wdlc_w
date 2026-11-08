// Central brand + structural config for the World Direct Link public site.
// Single source of truth for company facts, navigation, footer, and regulatory data.

export const company = {
  legalName: 'World Direct Link, Corp.',
  shortName: 'World Direct Link',
  tagline: 'Sending Money Home Since 1999',
  nmls: '1119263',
  foundedDisplay: 'November 2, 1999',
  foundedState: 'Georgia',
  address: {
    line1: '5405 Memorial Drive, Suite A104',
    city: 'Stone Mountain',
    state: 'GA',
    zip: '30083',
  },
  tollFree: '800-939-7185',
  phone: '404-909-8197',
  fax: '404-297-4321',
  email: 'info@worlddirectlink.com',
  emails: {
    general: 'info@worlddirectlink.com',
    compliance: 'support@worlddirectlink.com',
    lawEnforcement: 'wdlc@worlddirectlink.com',
    claims: 'support@worlddirectlink.com',
    returns: 'support@worlddirectlink.com',
  },
  complianceFax: '404-751-2809',
} as const;

// ── Policy effective dates ───────────────────────────────────────────────────
// Single source of truth for the "Effective date" shown on every legal / policy
// page. Update the date here whenever the corresponding policy text is revised
// - this is the record customers and regulators rely on, so it must reflect a
// real revision, never an auto-generated "current year". Keyed by route path.
// Dates are ISO (YYYY-MM-DD) and rendered human-readable at display time.
export const policyDates: Record<string, string> = {
  '/terms': '2026-06-20',
  '/privacy': '2026-06-20',
  '/licenses': '2026-06-20',
  '/compliance': '2026-06-20',
  '/legal/cookies': '2026-06-20',
  '/legal/electronic-communications': '2026-06-20',
};

/** Format an ISO date (YYYY-MM-DD) as "Month D, YYYY" without timezone drift. */
export function formatPolicyDate(input: string): string {
  // Anchor at midday UTC so the calendar date never shifts across time zones.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(input) ? new Date(`${input}T12:00:00Z`) : new Date(input);
  if (Number.isNaN(d.getTime())) return input;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

/** Human-readable effective date for a policy route, or null if none is set. */
export function policyEffectiveDate(path: string): string | null {
  const iso = policyDates[path];
  return iso ? formatPolicyDate(iso) : null;
}


export type NavNode = { label: string; href: string; children?: { label: string; href: string }[] };

// Top utility bar (always visible, above the primary nav)
export const utilityNav: { label: string; href: string }[] = [
  { label: 'Licenses', href: '/licenses' },
  { label: 'Report / Complaint', href: '/compliance/report' },
  { label: 'Agent Application', href: '/agents/become-an-agent' },
  { label: 'Contact Us', href: '/support/contact' },
];

// Primary header navigation
// Send Money leads (our main customer action); Licenses lives in the utility bar.
export const headerNav: NavNode[] = [
  {
    label: 'Send Money',
    href: '/send-money',
    children: [
      { label: 'Somalia', href: '/send-money/usa-to-somalia' },
      { label: 'Kenya', href: '/send-money/usa-to-kenya' },
      { label: 'East Africa', href: '/send-money/east-africa' },
      { label: 'Africa', href: '/send-money/africa' },
      { label: 'All Countries', href: '/send-money' },
    ],
  },
  {
    label: 'About Us',
    href: '/about',
  },
  {
    label: 'Services',
    href: '/services',
    children: [
      { label: 'Services Overview', href: '/services' },
      { label: 'Payout Methods', href: '/services#payout-methods' },
      { label: 'Check on a Transfer', href: '/services/track' },
    ],
  },
  {
    label: 'Agents & Partners',
    href: '/agents/become-an-agent',
    children: [
      { label: 'Find an Agent', href: '/find-an-agent' },
      { label: 'Become an Agent', href: '/agents/become-an-agent' },
      { label: 'Agent Resources', href: '/agents/resources' },
      { label: 'Partners', href: '/agents/partners' },
    ],
  },
  {
    label: 'Compliance',
    href: '/compliance',
    children: [
      { label: 'Compliance Overview', href: '/compliance' },
      { label: 'Fraud & Consumer Scams', href: '/compliance/fraud' },
      { label: 'Report or File a Complaint', href: '/compliance/report' },
      { label: 'Law Enforcement Requests', href: '/compliance/law-enforcement' },
      { label: 'Compliance Resources', href: '/compliance/resources' },
    ],
  },
  {
    label: 'News & Support',
    href: '/support/help',
    children: [
      { label: 'Newsroom', href: '/news' },
      { label: 'Help Center', href: '/support/help' },
      { label: 'Contact Us', href: '/support/contact' },
      { label: 'Report or File a Complaint', href: '/compliance/report' },
    ],
  },
];

// Footer columns
export const footerNav: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: 'World Direct Link',
    links: [
      { label: 'About Us', href: '/about' },
      { label: 'Licenses & Regulatory Disclosures', href: '/licenses' },
      { label: 'Contact Us', href: '/support/contact' },
    ],
  },
  {
    title: 'Services',
    links: [
      { label: 'Services Overview', href: '/services' },
      { label: 'Send Money', href: '/send-money' },
      { label: 'Payout Methods', href: '/services#payout-methods' },
      { label: 'Check on a Transfer', href: '/services/track' },
    ],
  },
  {
    title: 'Agents & Partners',
    links: [
      { label: 'Become an Agent', href: '/agents/become-an-agent' },
      { label: 'Agent Resources', href: '/agents/resources' },
      { label: 'Partners', href: '/agents/partners' },
    ],
  },
  {
    title: 'Compliance',
    links: [
      { label: 'Compliance Overview', href: '/compliance' },
      { label: 'Fraud & Consumer Scams', href: '/compliance/fraud' },
      { label: 'Report or File a Complaint', href: '/compliance/report' },
      { label: 'Law Enforcement Requests', href: '/compliance/law-enforcement' },
      { label: 'Compliance Resources', href: '/compliance/resources' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Help Center', href: '/support/help' },
      { label: 'Contact Us', href: '/support/contact' },
      { label: 'Report or File a Complaint', href: '/compliance/report' },
    ],
  },
];

// State money transmitter licenses - mirrors the public NMLS Consumer Access
// record for NMLS ID 1119263. `since` is each license's ORIGINAL ISSUE DATE per
// NMLS - not the company's 1999 formation date (the earliest license is 2002).
// Renewal years are deliberately not stored: NMLS is the live source and is
// linked from the page. `status` defaults to Active.
export type StateLicense = {
  state: string;
  number: string;
  status?: 'Active' | 'Pending' | 'Surrendered';
  since?: string;
  licenseType?: string;
};

export const licenses: StateLicense[] = [
  { state: 'Alaska', number: 'AKMT-10045', status: 'Active', since: 'Aug 27, 2010' },
  { state: 'Arizona', number: 'MT-0907819', status: 'Active', since: 'Mar 28, 2006' },
  { state: 'Colorado', number: '500171', status: 'Active', since: 'Sep 1, 2008' },
  { state: 'District of Columbia', number: 'MTR1119263', status: 'Active', since: 'May 22, 2025' },
  { state: 'Georgia', number: '19028', status: 'Active', since: 'Dec 24, 2003', licenseType: 'Money Transmitter License (home state)' },
  { state: 'Illinois', number: 'MT.0000238', status: 'Active', since: 'Jun 19, 2014' },
  { state: 'Kansas', number: 'MT.0000296', status: 'Active', since: 'Jun 2, 2025' },
  // NMLS lists no license number for Maine.
  { state: 'Maine', number: 'No number issued', status: 'Active', since: 'Dec 24, 2014' },
  { state: 'Maryland', number: '1119263', status: 'Active', since: 'Jun 5, 2025' },
  { state: 'Michigan', number: 'MT0026529', status: 'Active', since: 'Apr 17, 2025' },
  { state: 'Minnesota', number: 'MN-MT-51987', status: 'Active', since: 'Mar 7, 2002' },
  { state: 'Missouri', number: 'MO-26-4255', status: 'Active', since: 'Jan 3, 2006' },
  { state: 'North Dakota', number: 'MT104978', status: 'Active', since: 'May 1, 2025' },
  { state: 'Ohio', number: 'OHMT056', status: 'Active', since: 'Mar 11, 2008' },
  { state: 'South Dakota', number: '1119263.MT', status: 'Active', since: 'Apr 1, 2025' },
  { state: 'Tennessee', number: '1119263', status: 'Active', since: 'Feb 19, 2014' },
  { state: 'Texas', number: '3097', status: 'Active', since: 'Jan 31, 2014' },
  { state: 'Utah', number: '76', status: 'Active', since: 'Dec 31, 2015' },
  { state: 'Washington', number: '550-MT-25829', status: 'Active', since: 'Aug 3, 2004', licenseType: 'Money Transmitter (includes Currency Exchange)' },
  { state: 'Wisconsin', number: '114MT', status: 'Active', since: 'Jan 1, 2009' },
];

// Number of active money-transmission jurisdictions, computed from `licenses`
// so copy never drifts from the source of truth. Counted unique by jurisdiction
// (guards against two license rows for one state) and includes DC — hence
// "jurisdictions" is more accurate than "states".
export const activeJurisdictionCount = new Set(
  licenses.filter((l) => (l.status ?? 'Active') === 'Active').map((l) => l.state),
).size;

// Public NMLS Consumer Access record - the one place anyone can verify our license.
export const NMLS_RECORD_URL = `https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/${company.nmls}`;

// State-specific consumer complaint disclosures. Several states require a money
// transmitter to publish a specific notice telling consumers how to escalate a
// complaint to the state regulator. `general` applies in every state; keyed
// entries add or replace the wording where a state mandates exact language.
export const licenseDisclosureGeneral =
  'World Direct Link, Corp. is licensed as a money transmitter and is a FinCEN-registered Money Services Business (NMLS ID 1119263). Money transmission is offered only in the states listed above where the company holds an active license. License status and details can be verified on the NMLS Consumer Access website at nmlsconsumeraccess.org. If you have a complaint, first contact World Direct Link consumer assistance at 800-939-7185. If your complaint is not resolved, you may contact your state regulator using the information shown for each state.';

export const stateDisclosures: Record<string, string> = {
  Alaska:
    'For Alaska residents only: if your issue is unresolved by World Direct Link, Corp. (NMLS ID 1119263) at 800-939-7185, you may submit a formal complaint to the State of Alaska, Division of Banking & Securities. Download the complaint form from the Alaska Division of Banking & Securities website (commerce.alaska.gov/web/dbs/) and mail it with supporting documents to: Division of Banking & Securities, PO Box 110807, Juneau, AK 99811-0807. Questions: dbs.licensing@alaska.gov or (907) 465-2521.',
  Colorado:
    'Colorado Customer Notice. If you have a question about or problem with your transaction - the money you sent - you must contact World Direct Link, Corp., the money transmitter that processed your transaction, at 800-939-7185 for assistance. The Colorado Division of Banking does not have access to this transaction information. If you are a Colorado resident and have a complaint about World Direct Link, Corp., all complaints must be submitted in writing. Please complete the complaint form provided by the Colorado Division of Banking and return it, with supporting documentation, by mail or email to: Colorado Division of Banking, 1560 Broadway, Suite 975, Denver, CO 80202; email DORA_BankingWebsite@state.co.us; website banking.colorado.gov/industry/money-transmitters.',
  Georgia:
    'World Direct Link, Corp. conducts money transmission in Georgia. If you have a complaint or concern regarding money transmission services, please first contact World Direct Link customer support at 800-939-7185. If you are unable to resolve the issue directly with World Direct Link, you may file a complaint with the Consumer Financial Protection Bureau (consumerfinance.gov/complaint). You may also report issues involving money transmission in Georgia to the Georgia Department of Banking and Finance (dbf.georgia.gov); however, the Department is not authorized to resolve disputes between consumers and businesses and uses consumer-provided information in its regulatory process.',
  Illinois:
    'Illinois residents: suspected violations of the Illinois Transmitters of Money Act may be reported to the Illinois Department of Financial and Professional Regulation, Division of Financial Institutions, at 1-888-473-4858 or idfpr.com.',
  Maine:
    'Maine residents: the Maine Bureau of Consumer Credit Protection regulates money transmitters and handles consumer complaints. If your complaint is not resolved by World Direct Link, Corp. at 800-939-7185, you may contact the Bureau at 1-800-332-8529 (in Maine) or (207) 624-8527, or at maine.gov/pfr/consumercredit.',
  Maryland:
    'The Commissioner of Financial Regulation for the State of Maryland will accept questions or complaints from Maryland residents regarding World Direct Link, Corp. (NMLS ID 1119263). Maryland residents may contact the Office of Financial Regulation, ATTN: Consumer Response Unit, 100 S. Charles Street, Tower 1, Suite 5300, Baltimore, MD 21201; phone (410) 230-6077; toll-free (888) 784-0136; fax (410) 333-3866; or labor.maryland.gov/finance.',
  Minnesota:
    'To report fraud or suspected fraud in connection with money transmission services, please call World Direct Link customer support at 800-939-7185. Minnesota residents may also contact the Minnesota Department of Commerce at consumer.protection@state.mn.us, (651) 539-1600, or (800) 657-3602.',
  'South Dakota':
    'South Dakota residents: if you have questions or complaints about the money transmission services provided by World Direct Link, Corp. (800-939-7185), you may contact the South Dakota Division of Banking at (605) 773-3421 or dlr.sd.gov/banking.',
  Tennessee:
    'If World Direct Link, Corp. is unable to resolve your question or complaint regarding money transmission services, you may contact the Tennessee Department of Financial Institutions, Consumer Resources Section, Tennessee Tower, 26th Floor, 312 Rosa L. Parks Avenue, Nashville, TN 37243, toll-free at 1-800-778-4215 (fax 615-253-7794).',
  Texas:
    'If you have a complaint, first contact the consumer assistance division of World Direct Link, Corp. at 800-939-7185. If you still have an unresolved complaint regarding the company’s money transmission activity, please direct your complaint to: Texas Department of Banking, 2601 North Lamar Boulevard, Austin, Texas 78705, 1-877-276-5554 (toll free), www.dob.texas.gov. (Esta notificación también está disponible en el idioma en que se realizó la transacción.)',
  Utah:
    'Utah residents: the Utah Department of Financial Institutions accepts complaints in writing only. Submit a written complaint to complaints.dfi@utah.gov or via dfi.utah.gov; you may also call (801) 538-8830. Please first contact World Direct Link, Corp. at 800-939-7185.',
  Washington:
    'You should be aware that fraud may and does occur, and that fraudulent transactions may result in the loss of your money with no recourse. If you have questions or concerns regarding a transaction with World Direct Link, Corp., contact the Washington State Department of Financial Institutions, Division of Consumer Services, toll-free at 1-877-746-4334 or (360) 902-8703, or file a complaint at dfi.wa.gov.',
};


// State regulator contacts (for the canonical licenses page)
export const regulators: { state: string; contact: string }[] = [
  { state: 'Alaska', contact: '(907) 269-8140 · commerce.alaska.gov/bsc' },
  { state: 'Arizona', contact: '(602) 771-2800 · azdfi.gov' },
  { state: 'Colorado', contact: '(303) 894-7575 · banking.colorado.gov' },
  { state: 'District of Columbia', contact: '(202) 727-8000 · disb.dc.gov' },
  { state: 'Georgia', contact: '(770) 986-1633 · dbf.georgia.gov' },
  { state: 'Illinois', contact: '(217) 785-0820 · idfpr.com' },
  { state: 'Kansas', contact: '(785) 380-3939 · osbckansas.gov' },
  { state: 'Maine', contact: '(207) 624-8570 · maine.gov/pfr' },
  { state: 'Maryland', contact: '(410) 230-6077 · labor.maryland.gov/finance' },
  { state: 'Michigan', contact: '(517) 241-7000 · michigan.gov/lara' },
  { state: 'Minnesota', contact: '(651) 539-1700 · mn.gov/commerce' },
  { state: 'Missouri', contact: '(573) 751-4126 · difp.mo.gov' },
  { state: 'North Dakota', contact: '(800) 613-6743 · ndfid (state portal)' },
  { state: 'Ohio', contact: '(614) 728-8400 · com.ohio.gov' },
  { state: 'South Dakota', contact: '(605) 773-3421 · dlr.sd.gov/banking' },
  { state: 'Tennessee', contact: '(615) 741-2236 · tennessee.gov/tdfi' },
  { state: 'Texas', contact: '(512) 475-1300 · dob.texas.gov' },
  { state: 'Utah', contact: '(801) 538-8830 · dfi.utah.gov' },
  { state: 'Washington', contact: '(877) 746-4334 · dfi.wa.gov' },
  { state: 'Wisconsin', contact: '(608) 261-9555 · wdfi.org' },
];
