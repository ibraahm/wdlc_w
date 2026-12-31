// The values behind the dynamic values ({{company.tollFree}}) a page's text
// may use. Each comes from where the site already keeps it, so a page made in
// the console can never disagree with the footer or the licenses page.

import type { PageTokenValues } from '@wdlc/shared/pages/tokens';
import { company, NMLS_RECORD_URL } from './company';
import { formatDate } from './format';
import { activeJurisdictionCount, homeStateLicense } from './site';

const { address, emails } = company;

const BASE: Omit<PageTokenValues, 'page.effectiveDate' | 'date.year'> = {
  'company.legalName': company.legalName,
  'company.shortName': company.shortName,
  'company.tagline': company.tagline,
  'company.nmls': company.nmls,
  'company.nmlsUrl': NMLS_RECORD_URL,
  'company.foundedYear': company.foundedYear,
  'company.foundedDate': company.foundedDisplay,
  'company.foundedState': company.foundedState,
  'company.addressLine': address.line1,
  'company.city': address.city,
  'company.state': address.state,
  'company.zip': address.zip,
  'company.address': `${address.line1}, ${address.city}, ${address.state} ${address.zip}`,
  'company.tollFree': company.tollFree,
  'company.phone': company.phone,
  'company.fax': company.fax,
  'company.complianceFax': company.complianceFax,
  'company.email': company.email,
  'company.emailGeneral': emails.general,
  'company.emailCompliance': emails.compliance,
  'company.emailLawEnforcement': emails.lawEnforcement,
  'company.emailClaims': emails.claims,
  'company.emailReturns': emails.returns,
  'licenses.count': String(activeJurisdictionCount),
  'licenses.homeStateSince': homeStateLicense.since ?? '',
};

/** `effectiveDate` is the page's policy date (YYYY-MM-DD) from the route table, when it has one. */
export function pageTokenValues(effectiveDate?: string): PageTokenValues {
  return { ...BASE, 'page.effectiveDate': effectiveDate ? formatDate(effectiveDate) : '', 'date.year': String(new Date().getFullYear()) };
}
